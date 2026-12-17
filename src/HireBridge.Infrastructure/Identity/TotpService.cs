using System.Security.Cryptography;
using HireBridge.Application.Identity.Abstractions;
using OtpNet;

namespace HireBridge.Infrastructure.Identity;

/// <summary>
/// Gera e valida códigos TOTP (RFC 6238, 30s, 6 dígitos) — alinhado ao SECURITY.md seção 3.3.
/// </summary>
public sealed class TotpService : ITotpService
{
    public string GenerateSecret()
    {
        var bytes = RandomNumberGenerator.GetBytes(20); // 160 bits
        return Base32Encoding.ToString(bytes);
    }

    public string GetQrCodeUri(string email, string secret)
        => GetQrCodeUri(email, secret, "HireBridge");

    public string GetQrCodeUri(string email, string secret, string issuer)
    {
        var escapedIssuer = Uri.EscapeDataString(issuer);
        var escapedEmail = Uri.EscapeDataString(email);
        return $"otpauth://totp/{escapedIssuer}:{escapedEmail}?secret={secret}&issuer={escapedIssuer}&algorithm=SHA1&digits=6&period=30";
    }

    public bool Verify(string secret, string code)
    {
        var totp = new Totp(Base32Encoding.ToBytes(secret));
        return totp.VerifyTotp(code, out _, new VerificationWindow(previous: 1, future: 1));
    }
}
