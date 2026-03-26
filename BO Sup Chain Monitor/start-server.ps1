param(
  [int]$Port = 8080
)

$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$listener = New-Object System.Net.HttpListener
$prefix = "http://localhost:$Port/"

try {
  $listener.Prefixes.Add($prefix)
  $listener.Start()
} catch {
  Write-Host "Could not start server on $prefix" -ForegroundColor Red
  Write-Host "Try a different port, for example:" -ForegroundColor Yellow
  Write-Host "powershell -ExecutionPolicy Bypass -File `"$PSCommandPath`" -Port 8081"
  exit 1
}

Write-Host ""
Write-Host "Bulb Onion Supply Chain Monitor is running." -ForegroundColor Green
Write-Host "Open: $prefix" -ForegroundColor Cyan
Write-Host "Press Ctrl+C to stop the server." -ForegroundColor Yellow
Write-Host ""

$contentTypes = @{
  ".html" = "text/html; charset=utf-8"
  ".css"  = "text/css; charset=utf-8"
  ".js"   = "application/javascript; charset=utf-8"
  ".json" = "application/json; charset=utf-8"
  ".svg"  = "image/svg+xml"
  ".png"  = "image/png"
  ".jpg"  = "image/jpeg"
  ".jpeg" = "image/jpeg"
  ".ico"  = "image/x-icon"
}

while ($listener.IsListening) {
  try {
    $context = $listener.GetContext()
    $requestPath = $context.Request.Url.AbsolutePath.TrimStart("/")

    if ([string]::IsNullOrWhiteSpace($requestPath)) {
      $requestPath = "index.html"
    }

    $requestPath = $requestPath -replace "/", "\"
    $safePath = [System.IO.Path]::GetFullPath((Join-Path $root $requestPath))

    if (-not $safePath.StartsWith($root, [System.StringComparison]::OrdinalIgnoreCase) -or -not (Test-Path $safePath -PathType Leaf)) {
      $context.Response.StatusCode = 404
      $buffer = [System.Text.Encoding]::UTF8.GetBytes("404 Not Found")
      $context.Response.ContentType = "text/plain; charset=utf-8"
      $context.Response.OutputStream.Write($buffer, 0, $buffer.Length)
      $context.Response.Close()
      continue
    }

    $extension = [System.IO.Path]::GetExtension($safePath).ToLowerInvariant()
    $context.Response.ContentType = if ($contentTypes.ContainsKey($extension)) { $contentTypes[$extension] } else { "application/octet-stream" }

    $bytes = [System.IO.File]::ReadAllBytes($safePath)
    $context.Response.ContentLength64 = $bytes.Length
    $context.Response.OutputStream.Write($bytes, 0, $bytes.Length)
    $context.Response.Close()
  } catch [System.Net.HttpListenerException] {
    break
  } catch {
    try {
      $context.Response.StatusCode = 500
      $buffer = [System.Text.Encoding]::UTF8.GetBytes("500 Internal Server Error")
      $context.Response.ContentType = "text/plain; charset=utf-8"
      $context.Response.OutputStream.Write($buffer, 0, $buffer.Length)
      $context.Response.Close()
    } catch {
    }
  }
}

if ($listener.IsListening) {
  $listener.Stop()
}
$listener.Close()
