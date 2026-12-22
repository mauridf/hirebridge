using System.Security.Cryptography;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Extensions.Configuration;

namespace HireBridge.ContractTests;

/// <summary>
/// Sobe a API em memória com WebApplicationFactory, fornecendo configuração
/// mínima válida (chaves JWT RSA efêmeras, MfaKey e connection string fictícia).
/// </summary>
public sealed class ApiWebApplicationFactory : WebApplicationFactory<Program>
{
    private readonly string _privateKeyBase64;
    private readonly string _publicKeyBase64;

    public ApiWebApplicationFactory()
    {
        using var rsa = RSA.Create(2048);
        _privateKeyBase64 = Convert.ToBase64String(rsa.ExportPkcs8PrivateKey());
        _publicKeyBase64 = Convert.ToBase64String(rsa.ExportSubjectPublicKeyInfo());
    }

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        builder.UseEnvironment("Development");

        builder.ConfigureAppConfiguration((_, config) =>
        {
            config.AddInMemoryCollection(new Dictionary<string, string?>
            {
                ["ConnectionStrings:Default"] = "Host=localhost;Port=5432;Database=hirebridge_contract;Username=hirebridge;Password=hirebridge_contract",
                ["Jwt:Issuer"] = "http://localhost:5295",
                ["Jwt:Audience"] = "http://localhost:3000",
                ["Jwt:PrivateKeyBase64"] = _privateKeyBase64,
                ["Jwt:PublicKeyBase64"] = _publicKeyBase64,
                ["Security:MfaKey"] = Convert.ToBase64String(new byte[32]),
                ["Security:WebhookKey"] = "contract-test-webhook-key",
                ["Security:DataProtectionKey"] = "contract-test-data-protection-key",
                ["App:AllowedOrigins"] = "http://localhost:3000"
            });
        });
    }
}
