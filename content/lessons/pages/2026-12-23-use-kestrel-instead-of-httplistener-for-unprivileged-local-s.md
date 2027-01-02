## Background

In .NET desktop applications running on Windows, companion services often need to run an embedded HTTP server to accept uploads or pair with mobile devices over the local network. System.Net.HttpListener relies on the kernel-mode Windows HTTP Server API (http.sys). By default, http.sys enforces access control lists on URL registrations. Standard user accounts without administrative privileges can only listen on localhost or 127.0.0.1. Binding a specific LAN IP address or a wildcard prefix requires an explicit URL reservation created beforehand with administrative commands like netsh http add urlacl.

## What happened

The initial implementation of `LocalWirelessServer` in [pull request #1](https://github.com/smile-plzz/iBackup-windows-software/pull/1) used `HttpListener` to accept photos and videos from iPhones over local Wi-Fi. It attempted to register prefixes for `localhost`, `127.0.0.1`, and the detected LAN IP address. When run without administrator rights, binding the LAN IP failed with an exception, falling back silently to `localhost`. As a result, phones on the Wi-Fi network could never reach the desktop app. In [commit d005d24](https://github.com/smile-plzz/iBackup-windows-software/commit/d005d24d83334713f9999063223225c3761899ee), the author replaced `HttpListener` with an embedded ASP.NET Core `WebApplication` running Kestrel. Kestrel binds managed TCP sockets directly in user space, allowing `kestrel.ListenAnyIP(options.Port)` to succeed under standard user accounts.

## Why it happens

HttpListener is a thin wrapper over http.sys. Windows uses http.sys to coordinate port sharing and routing across system services, restricting endpoint registration to administrators to prevent unprivileged processes from hijacking network traffic. Binding non-loopback addresses without pre-configured URL reservations therefore triggers access denial errors. In contrast, Kestrel bypasses http.sys entirely and binds sockets directly via Winsock in user space. Any unprivileged process can bind high ports across available local network interfaces without special system-level permissions.

## What to do

Replace `HttpListener` with an embedded ASP.NET Core `WebApplication` configured via `CreateSlimBuilder`. Use Kestrel socket binding options to listen across all interfaces or loopback without requiring administrative elevation: 

```csharp
var builder = WebApplication.CreateSlimBuilder(new WebApplicationOptions { Args = [], ContentRootPath = AppContext.BaseDirectory });
builder.Logging.ClearProviders();
builder.WebHost.ConfigureKestrel(kestrel =>
{
    kestrel.AddServerHeader = false;
    kestrel.Limits.MaxRequestBodySize = null;
    if (options.LoopbackOnly)
    {
        kestrel.Listen(IPAddress.Loopback, options.Port);
    }
    else
    {
        kestrel.ListenAnyIP(options.Port);
    }
});
```

## When it does not apply

Hosting Kestrel requires referencing ASP.NET Core libraries, increasing desktop application binary size compared to the built-in `HttpListener`. Listening across local network interfaces still requires that Windows Defender Firewall permits inbound traffic on the chosen port.

## How to check

Look for `HttpListener` in desktop projects that bind non-loopback IP prefixes. Run the application from an unprivileged Windows account and attempt to connect from another device on the Wi-Fi network. If connection succeeds without `HttpListenerException` or fallback to loopback, the user-space socket binding works.
