<a name="корпоративная-сеть"></a>

# Corporate network

[Documentation](en/README.md) · [Providers](providers.md) · [Web](web.md)

ChiselCode supports HTTP/HTTPS proxy, additional trust certificates and mTLS client certificates for LLM API, remote HTTP MCP and native Web. Settings are set in the user's environment before launch; repository and web pages cannot install proxy or weaken TLS. `/settings` → Web and `chisel web status --json` show a state without passwords, PEM and private key paths.

<a name="proxy-в-windows-terminal"></a>

## Proxy in Windows Terminal

Example for PowerShell:

```powershell
$env:HTTPS_PROXY = "http://proxy.company.example:8080"
$env:HTTP_PROXY = "http://proxy.company.example:8080"
$env:NO_PROXY = "localhost,127.0.0.1,::1,.company.example"
chisel
```

In bash/zsh:

```sh
export HTTPS_PROXY=http://proxy.company.example:8080
export HTTP_PROXY=http://proxy.company.example:8080
export NO_PROXY='localhost,127.0.0.1,::1,.company.example'
chisel
```

HTTPS queries select `https_proxy` / `HTTPS_PROXY`, then `http_proxy` / `HTTP_PROXY`. HTTP uses HTTP proxy. Lowercase takes precedence. `no_proxy` / `NO_PROXY` accept comma- or space-separated exact addresses, `.example.com`, `*.example.com`, optional port, IP/CIDR and `*`. Rule `.example.com` includes the domain itself; `*.example.com` - subdomains only.

Basic authentication is supported in proxy URL: `http://user:password@proxy.company.example:8080`. Install it through your organization's secure means: do not add the password to `.chiselrc`, agent messages, documentation, or general shell scripts. Proxy authorization is transmitted only to the proxy with CONNECT. SOCKS, NTLM, and Kerberos are not automatically enabled.

<a name="собственный-центр-сертификации"></a>

## Own certification authority

If the organization is verifying HTTPS through its CA, add the PEM trust certificate:

```powershell
$env:NODE_EXTRA_CA_CERTS = "C:\Certificates\company-ca.pem"
chisel
```

```sh
export NODE_EXTRA_CA_CERTS=/etc/company/company-ca.pem
chisel
```

The additional CA extends the trust by maintaining chain and hostname verification. By default, the built-in roots and available OS roots are used. `CHISEL_CERT_STORE=bundled`, `system` or `bundled,system` limits sources of trust; an empty store without an additional CA causes an error. `NODE_TLS_REJECT_UNAUTHORIZED=0` does not disable checking in this transport.

## mTLS

Specify the client certificate, its private key, and the addresses that are allowed to offer this identity:

```powershell
$env:CHISEL_CLIENT_CERT = "C:\Certificates\client.pem"
$env:CHISEL_CLIENT_KEY = "C:\Certificates\client-key.pem"
$env:CHISEL_CLIENT_CERT_HOSTS = "gateway.company.example,proxy.company.example"
chisel
```

```sh
export CHISEL_CLIENT_CERT=/etc/company/client.pem
export CHISEL_CLIENT_KEY=/etc/company/client-key.pem
export CHISEL_CLIENT_CERT_HOSTS='gateway.company.example proxy.company.example'
chisel
```

For encrypted PEM, use `CHISEL_CLIENT_KEY_PASSPHRASE` from a secure environment. Exact hostname and `*.company.example` are supported; universal `*` is prohibited. All three main variables are required together. The certificate is not offered to any arbitrary public site. TLS proxy and target server are configured independently, including their mTLS. After changing the certificate files, restart the application: PEM is cached in memory.

<a name="проверить-подключение"></a>

## Check connection

```sh
chisel web status --json
chisel --allow web_fetch web test --url https://react.dev/reference/
chisel --allow web_search web test --search 'React Server Actions official documentation'
chisel mcp doctor
```

Permissions continue to apply: the presence of a proxy or CA in itself does not give the agent access to the Internet. In Bypass, confirmations are not needed, but explicit Deny and SSRF Web protection are preserved.

Native Web verifies all DNS responses and tunnels CONNECT to the verified public IP, preserving the original Host/SNI and certificate verification. This prevents the DNS proxy from being re-enabled on the private network. Some corporate proxies require a hostname in CONNECT; they need to allow verified IPs on ports 80/443. ChiselCode does not switch to a weaker check. The private network is not accessible via the Web; local LLM and explicitly configured MCP have their own access rules.

If there is an error, check the correctness of proxy URL, port availability, trust in the CA and hostname of the certificate, the cert/key pair and the list of mTLS addresses. HTTP 407 means that the proxy requires authorization. HTTP 403 may come from a corporate filter or website; ChiselCode does not bypass ban or login. Auto can fall back from Exa to Parallel after a quota error if Parallel is allowed. If all services are unavailable, use open sources, try again later, or choose your Brave. HTTP 403, deny and general limits are not bypassed by switching the service.
