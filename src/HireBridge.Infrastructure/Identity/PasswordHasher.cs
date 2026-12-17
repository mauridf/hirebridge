using System.Security.Cryptography;
using System.Text;
using HireBridge.Application.Identity.Abstractions;
using Konscious.Security.Cryptography;

namespace HireBridge.Infrastructure.Identity;

/// <summary>
/// Hash de senha com Argon2id (SECURITY.md seção 3.1: memory=64MB, iterations=3, parallelism=1).
/// Formato armazenado: base64(salt)[16] + base64(hash)[32], em uma única string.
/// </summary>
public sealed class PasswordHasher : IPasswordHasher
{
    private const int SaltSize = 16;
    private const int HashSize = 32;
    private const int MemorySizeKb = 64 * 1024; // 64 MB
    private const int Iterations = 3;
    private const int Parallelism = 1;

    public string Hash(string password)
    {
        var salt = RandomNumberGenerator.GetBytes(SaltSize);
        var hash = ComputeHash(password, salt);
        return $"{Convert.ToBase64String(salt)}.{Convert.ToBase64String(hash)}";
    }

    public bool Verify(string password, string storedHash)
    {
        var parts = storedHash.Split('.');
        if (parts.Length != 2) return false;

        var salt = Convert.FromBase64String(parts[0]);
        var expected = Convert.FromBase64String(parts[1]);
        var actual = ComputeHash(password, salt);

        return CryptographicOperations.FixedTimeEquals(actual, expected);
    }

    private static byte[] ComputeHash(string password, byte[] salt)
    {
        using var argon2 = new Argon2id(Encoding.UTF8.GetBytes(password))
        {
            Salt = salt,
            DegreeOfParallelism = Parallelism,
            Iterations = Iterations,
            MemorySize = MemorySizeKb
        };
        return argon2.GetBytes(HashSize);
    }
}
