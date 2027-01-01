using System;
using System.Drawing;
using System.IO;
using System.Runtime.InteropServices;
using System.Threading.Tasks;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

[assembly: System.Reflection.AssemblyTitle("MASKIT")]
[assembly: System.Reflection.AssemblyProduct("MASKIT")]
[assembly: System.Reflection.AssemblyVersion("1.0.0.0")]

internal partial class Maskit : Form
{
    const string Host = "maskit.example";
    const string Home = "https://" + Host + "/app/index.html";
    readonly WebView2 browser = new WebView2();
    readonly string root, profile;
    bool canClose, checking, saving;

    [DllImport("dwmapi.dll")]
    static extern int DwmSetWindowAttribute(IntPtr hwnd, int attribute, ref int value, int size);

    [STAThread]
    static void Main()
    {
        Application.EnableVisualStyles();
        Application.SetCompatibleTextRenderingDefault(false);
        var profile = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),
                                   "MASKIT", "WebView2");
        Application.Run(new Maskit(AppDomain.CurrentDomain.BaseDirectory, profile));
    }

    internal Maskit(string folder, string data)
    {
        root = folder;
        profile = data;
        Text = "MASKIT";
        Icon = Icon.ExtractAssociatedIcon(Application.ExecutablePath);
        StartPosition = FormStartPosition.CenterScreen;
        Rectangle work = Screen.PrimaryScreen.WorkingArea;
        Size = new Size(Math.Min(1440, work.Width), Math.Min(920, work.Height));
        MinimumSize = new Size(Math.Min(850, work.Width), Math.Min(550, work.Height));
        BackColor = Color.FromArgb(22,22,22);
        browser.DefaultBackgroundColor = BackColor;
        browser.Dock = DockStyle.Fill;
        Controls.Add(browser);
    }

    protected override async void OnShown(EventArgs args)
    {
        base.OnShown(args);
        int on = 1, ink = 0x161616;
        DwmSetWindowAttribute(Handle, 20, ref on, 4);
        DwmSetWindowAttribute(Handle, 35, ref ink, 4);
        try
        {
            foreach(string file in new[] {"index.html","style.css","app.js","art.js","hana.js","fx.js","endfield.css"})
                if(!File.Exists(Path.Combine(root, "app", file)))
                    throw new FileNotFoundException("找不到 app\\" + file + "。请将程序和资源文件夹放在一起。");
            var env = await CoreWebView2Environment.CreateAsync(null, profile, null);
            if(IsDisposed) return;
            await browser.EnsureCoreWebView2Async(env);
            var core = browser.CoreWebView2;
            browser.AllowExternalDrop = true;
            core.Settings.IsStatusBarEnabled = false;
            core.Settings.IsZoomControlEnabled = false;
            core.Settings.IsPinchZoomEnabled = false;
            core.Settings.AreHostObjectsAllowed = false;
            core.Settings.IsGeneralAutofillEnabled = false;
            core.Settings.IsPasswordAutosaveEnabled = false;
            core.SetVirtualHostNameToFolderMapping(Host, root, CoreWebView2HostResourceAccessKind.Deny);
            core.NavigationStarting += (s,e) => {
                if(e.Uri != Home) e.Cancel = true;
            };
            core.NewWindowRequested += (s,e) => e.Handled = true;
            // Repeated exports from this local UI still require SaveFileDialog
            // for every individual PNG or JPEG.
            core.PermissionRequested += (s,e) => {
                if(e.PermissionKind==CoreWebView2PermissionKind.MultipleAutomaticDownloads &&
                   e.Uri.StartsWith("https://"+Host+"/",StringComparison.Ordinal))
                {
                    e.SavesInProfile=false;
                    e.State=CoreWebView2PermissionState.Allow;
                }
            };
            core.DownloadStarting += Download;
            core.NavigationCompleted += (s,e) => {
                if(e.IsSuccess) browser.Focus();
                else if(e.WebErrorStatus != CoreWebView2WebErrorStatus.OperationCanceled)
                    Fail("无法读取本地界面。请检查 app 文件夹。\n"+e.WebErrorStatus);
            };
            core.Navigate(Home);
        }
        catch(Exception ex)
        {
            if(!IsDisposed) Fail("无法启动 MASKIT。请检查本地资源和 Microsoft Edge WebView2 运行时。\n"+ex.Message);
        }
    }

    protected virtual void Fail(string message)
    {
        MessageBox.Show(this,message,Text,MessageBoxButtons.OK,MessageBoxIcon.Warning);
        canClose = true;
        Close();
    }

    protected virtual string PickDestination(string name, string extension)
    {
        using(var dialog = new SaveFileDialog())
        {
            dialog.Title = "MASKIT / 保存图片";
            dialog.FileName = name;
            dialog.AddExtension = true;
            dialog.DefaultExt = extension;
            dialog.Filter = extension == "png" ? "PNG 图片 (*.png)|*.png" : "JPEG 图片 (*.jpg;*.jpeg)|*.jpg;*.jpeg";
            dialog.OverwritePrompt = true;
            dialog.RestoreDirectory = true;
            return dialog.ShowDialog(this)==DialogResult.OK ? dialog.FileName : null;
        }
    }

    // Yield out of WebView2's event callback before opening a modal Windows dialog.
    async void Download(object sender, CoreWebView2DownloadStartingEventArgs e)
    {
        var op = e.DownloadOperation;
        if(saving || !op.Uri.StartsWith("blob:https://"+Host+"/",StringComparison.Ordinal) ||
            (op.MimeType!="image/png" && op.MimeType!="image/jpeg"))
        {
            e.Cancel=true;
            if(!saving) Report("failed");
            return;
        }
        saving=true;
        e.Handled=true;
        var hold=e.GetDeferral();
        try
        {
            await Task.Yield();
            string ext=op.MimeType=="image/png" ? "png" : "jpg";
            string name=Path.GetFileName(e.ResultFilePath);
            string output=PickDestination(name,ext);
            if(output==null)
            {
                e.Cancel=true;
                Report("cancel");
                return;
            }
            e.ResultFilePath=output;
            EventHandler<object> completed=null;
            completed=(s,args)=>{
                if(op.State==CoreWebView2DownloadState.InProgress) return;
                op.StateChanged-=completed;
                Report(op.State==CoreWebView2DownloadState.Completed ? "saved" : "failed");
            };
            op.StateChanged+=completed;
        }
        catch(Exception)
        {
            e.Cancel=true;
            Report("failed");
        }
        finally { hold.Complete(); }
    }

    void Report(string status)
    {
        saving=false;
        if(!IsDisposed) browser.CoreWebView2.PostWebMessageAsString(status);
    }

    protected override async void OnFormClosing(FormClosingEventArgs e)
    {
        base.OnFormClosing(e);
        if(canClose || browser.CoreWebView2==null || e.CloseReason!=CloseReason.UserClosing) return;
        e.Cancel=true;
        if(checking || saving) return;
        checking=true;
        try
        {
            var query=browser.CoreWebView2.ExecuteScriptAsync("typeof dirty !== 'undefined' && dirty");
            bool warn=await Task.WhenAny(query,Task.Delay(1500))!=query || await query=="true";
            if(warn && MessageBox.Show(this,"尚有未导出的编辑，确定关闭吗？","MASKIT",
                MessageBoxButtons.YesNo,MessageBoxIcon.Question,MessageBoxDefaultButton.Button2)!=DialogResult.Yes) return;
        }
        catch { /* A terminated renderer cannot answer the query. */ }
        finally { checking=false; }
        canClose=true;
        BeginInvoke(new Action(Close));
    }
}
