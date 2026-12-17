using System.Security.Cryptography;
using System.Text;
using HireBridge.Application.Identity.Abstractions;
using Microsoft.Extensions.Options;

namespace HireBridge.Infrastructure.Identity;

/// <summary>
/// Cifra segredos (MFA, webhooks) com AES-256-GCM (SECURITY.md seção 6).
/// </summary>
public sealed class SecretProtector(IOptions<SecurityOptions> options) : ISecretProtector
{
    private readonly byte[] _key = Convert.FromBase64String(options.Value.MfaKey);

    public string Protect(string plaintext)
    {
        var nonce = RandomNumberGenerator.GetBytes(12);
        var plainBytes = Encoding.UTF8.GetBytes(plaintext);
        var cipherBytes = new byte[plainBytes.Length];
        var tag = new byte[16];

        using var aes = new AesGcm(_key, 16);
        aes.Encrypt(nonce, plainBytes, cipherBytes, tag);

        var result = new byte[nonce.Length + tag.Length + cipherBytes.Length];
        Buffer.BlockCopy(nonce, 0, result, 0, nonce.Length);
        Buffer.BlockCopy(tag, 0, result, nonce.Length, tag.Length);
        Buffer.BlockCopy(cipherBytes, 0, result, nonce.Length + tag.Length, cipherBytes.Length);

        return Convert.ToBase64String(result);
    }

    public string Unprotect(string protectedBase64)
    {
        var data = Convert.FromBase64String(protectedBase64);
        var nonce = data[..12];
        var tag = data[12..28];
        var cipher = data[28..];
        var plain = new byte[cipher.Length];

        using var aes = new AesGcm(_key, 16);
        aes.Decrypt(nonce, cipher, tag, plain);

        return Encoding.UTF8.GetString(plain);
    }
}

public sealed class SecurityOptions
{
    public const string SectionName = "Security";

    public string MfaKey { get; set; } = string.Empty;
    public string WebhookKey { get; set; } = string.Empty;
    public string DataProtectionKey { get; set; } = string.Empty;
}
