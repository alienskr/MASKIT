using System;
using System.Drawing;
using System.IO;
using System.Threading.Tasks;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

internal class Verify : Maskit
{
    static readonly string Dir=AppDomain.CurrentDomain.BaseDirectory;
    static readonly string Log=Path.Combine(Dir,"result.txt");
    static string Picture=Path.Combine(Dir,"saved.png");
    WebView2 view;
    bool first=true;
    [STAThread]
    static void Main(string[] args)
    {
        File.WriteAllText(Log,"Launching\n");
        Application.EnableVisualStyles();
        Application.SetCompatibleTextRenderingDefault(false);
        Application.Run(new Verify(args[0]));
    }

    Verify(string path):base(path,Path.Combine(Dir,"test-profile"))
    {
        view=(WebView2)Controls[0];
        Opacity=0;
        ShowInTaskbar=false;
        Width=1300;
        Height=800;
    }

    protected override string PickDestination(string filename,string extension)
    {
        File.AppendAllText(Log,"Save dialog request: "+filename+" ("+extension+")\n");
        if(first){first=false;return null;}
        return Path.ChangeExtension(Picture,extension);
    }
    protected override void Fail(string message)
    {
        File.AppendAllText(Log,"FAILED "+message);
        Environment.Exit(1);
    }
    async Task<string> JS(string expr)
    {
        return await view.CoreWebView2.ExecuteScriptAsync(expr);
    }
    async Task Wait(string condition)
    {
        for(int i=0;i<60;i++){
            if(await JS(condition)=="true")return;
            await Task.Delay(100);
        }
        throw new Exception("Timeout: "+condition+" "+await JS("document.title + ' / ' +document.body.innerText.slice(0,350)"));
    }
    protected override async void OnShown(EventArgs e)
    {
        base.OnShown(e);
        try
        {
            for(int i=0;i<100&&view.CoreWebView2==null;i++)await Task.Delay(100);
            await Wait("document.title==='MASKIT' && document.querySelectorAll('.tile').length===16 && !!nativeHost");
            File.AppendAllText(Log,"WebView2 "+view.CoreWebView2.Environment.BrowserVersionString+"\n");
            if(await JS("matchMedia('(prefers-reduced-motion: reduce)').matches")=="false")
            {
                await Wait("document.documentElement.classList.contains('mk-boot') && document.querySelectorAll('#mk-planes path').length===11");
                await Task.Delay(280);
                using(var stream=File.Create(Path.Combine(Dir,"startup.png")))
                    await view.CoreWebView2.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png,stream);
                File.AppendAllText(Log,"Startup animation loaded\n");
            }
            await Wait("!document.querySelector('#mk-intro,#mk-review') && !document.documentElement.classList.contains('mk-boot')");
            if(await JS(@"(() => {
                const bounds = () => JSON.stringify(['nav','#guide','.settings'].map(s=>
                    document.querySelector(s).getBoundingClientRect().toJSON()))
                const initial=bounds()
                return ['mine','type','built'].every(id=>{
                    document.querySelector('[data-tab='+id+']').click()
                    return bounds()===initial && getComputedStyle($(id)).visibility==='visible'
                })
            })()")!="true") throw new Exception("Sticker library moved during tab change");
            File.AppendAllText(Log,"Library tab positions OK\n");
            await JS(@"const sample=document.createElement('canvas');sample.width=1024;sample.height=768;
              const g=sample.getContext('2d');g.fillStyle='#bbccdd';g.fillRect(0,0,1024,768);
              sample.toBlob(b=>openFile(new File([b],'test.png',{type:'image/png'})))");
            await Wait("!!base && base.width===1024");
            await JS("commit();stamp({x:512,y:384});sync()");
            await Task.Delay(600);
            using(var stream=File.Create(Path.Combine(Dir,"window.png")))
                await view.CoreWebView2.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png,stream);
            await JS("$('export').click();$('download').click()");
            await Wait("!$('download').disabled && dirty && $('save').open");
            await JS("$('download').click()");
            await Wait("!$('download').disabled && !dirty && !$('save').open");
            using(var bmp=new Bitmap(Picture))
            {
                if(bmp.Width!=1024||bmp.Height!=768||bmp.GetPixel(512,384)==bmp.GetPixel(0,0))throw new Exception("Wrong export");
            }
            File.AppendAllText(Log,"Original dimensions and sticker pixels OK\n");
            await JS("$('export').click();document.querySelector('[value=jpeg]').click();$('download').click()");
            await Wait("!$('download').disabled && !$('save').open");
            using(var jpg=new Bitmap(Path.ChangeExtension(Picture,"jpg")))
            {
                if(jpg.Width!=1024||jpg.Height!=768||jpg.GetPixel(512,384)==jpg.GetPixel(0,0))throw new Exception("Wrong JPG");
            }
            File.AppendAllText(Log,"JPG OK\n");
            await JS("document.title='Reloading'");
            view.CoreWebView2.Reload();
            await Wait("document.title==='MASKIT' && document.querySelectorAll('.tile').length===16 && !base");
            File.AppendAllText(Log,"PASS\n");
            Environment.Exit(0);
        }
        catch(Exception ex){Fail(ex.ToString());}
    }
}
