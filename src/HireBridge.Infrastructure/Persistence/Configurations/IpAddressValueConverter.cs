using System.Net;
using Microsoft.EntityFrameworkCore.Storage.ValueConversion;

namespace HireBridge.Infrastructure.Persistence.Configurations;

/// <summary>
/// Converte a string de IP da camada de domínio para IPAddress, tipo nativo
/// mapeado pelo Npgsql para colunas PostgreSQL inet.
/// </summary>
internal static class IpAddressValueConverter
{
    public static readonly ValueConverter<string?, IPAddress?> Instance = new(
        ip => ToAddress(ip),
        address => address == null ? null : address.ToString());

    private static IPAddress? ToAddress(string? value)
        => string.IsNullOrWhiteSpace(value) ? null : IPAddress.Parse(value.Trim());
}
