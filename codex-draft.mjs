import {spawn} from 'node:child_process';
import path from 'node:path';

// Target the installed Codex package. Keep the prompt out of PowerShell source,
// arguments and logs. A successful launch is not proof the editor accepted it.
const windowsLauncher=String.raw`
$ErrorActionPreference = "Stop"
Add-Type -AssemblyName System.Runtime.WindowsRuntime
$null = [Windows.System.Launcher, Windows.System, ContentType=WindowsRuntime]
$null = [Windows.System.LauncherOptions, Windows.System, ContentType=WindowsRuntime]
$opts = [Windows.System.LauncherOptions]::new()
$app = Get-AppxPackage -Name OpenAI.Codex | Select-Object -First 1
if (-not $app) { exit 1 }
$opts.TargetApplicationPackageFamilyName = $app.PackageFamilyName
$opts.DisplayApplicationPicker = $false
$uri = [uri][Console]::In.ReadToEnd()
if ($uri.Scheme -ne "codex" -or $uri.Host -ne "threads") { exit 1 }
$op = [Windows.System.Launcher]::LaunchUriAsync($uri, $opts)
$asTask = [System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object {
    $_.Name -eq "AsTask" -and $_.IsGenericMethod -and $_.GetParameters().Count -eq 1 -and $_.GetGenericArguments().Count -eq 1
} | Select-Object -First 1
$task = $asTask.MakeGenericMethod([bool]).Invoke($null, @($op))
if (-not $task.Result) { exit 1 }
`;

export function draftUri(id,message){
  if(!/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(id)||!message)throw new Error('无效草稿');
  // The rich-text composer parses Markdown on prefill. Protect the one-line
  // JSON from unescaping quotes and turning the rest of a row into a URL.
  // Keep the clipboard, preview and direct queue payload byte-for-byte intact.
  const prompt=message.toWellFormed().split('\n').map(line=>
    line.startsWith('{')&&line.endsWith('}')?'```json\n'+line+'\n```':line
  ).join('\n');
  return 'codex://threads/'+id.toLowerCase()+'?prompt='+encodeURIComponent(prompt);
}

export async function openDraft(id,message){
  const uri=draftUri(id,message);
  const windows=process.platform==='win32';
  if((!windows&&process.platform!=='darwin')||uri.length>64000)return {opened:false};
  const command=windows?path.join(process.env.SystemRoot,'System32','WindowsPowerShell','v1.0','powershell.exe'):'/usr/bin/open';
  const args=windows?['-NoProfile','-NonInteractive','-Command',windowsLauncher]:['-b','com.openai.codex',uri];
  return new Promise(resolve=>{
    const child=spawn(command,args,{shell:false,windowsHide:true,stdio:['pipe','ignore','ignore'],timeout:9000});
    child.once('error',()=>resolve({opened:false}));
    child.stdin.on('error',()=>resolve({opened:false}));
    child.once('close',code=>resolve({opened:code===0}));
    child.stdin.end(windows?uri:undefined);
  });
}
