using System.Text.RegularExpressions;

namespace HireBridge.Application.Ai.Common;

/// <summary>
/// Remove/mascara PII antes de enviar ao provedor de IA.
/// Alinhado ao IA_E_MATCHING seção 8.1 e SECURITY.md seção 8.
/// </summary>
public static class PiiRedactor
{
    private static readonly Regex EmailRegex = new(@"[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}", RegexOptions.Compiled);
    private static readonly Regex PhoneRegex = new(@"(\+?\d{1,3}[\s-]?)?(\(?\d{2,3}\)?[\s-]?)?\d{4,5}[\s-]?\d{4}", RegexOptions.Compiled);
    private static readonly Regex CpfRegex = new(@"\d{3}\.\d{3}\.\d{3}-\d{2}", RegexOptions.Compiled);
    private static readonly Regex CnpjRegex = new(@"\d{2}\.\d{3}\.\d{3}/\d{4}-\d{2}", RegexOptions.Compiled);

    public static string Redact(string text)
    {
        if (string.IsNullOrWhiteSpace(text)) return text;
        var result = EmailRegex.Replace(text, "[EMAIL]");
        result = PhoneRegex.Replace(result, "[PHONE]");
        result = CpfRegex.Replace(result, "[CPF]");
        result = CnpjRegex.Replace(result, "[CNPJ]");
        return result;
    }
}
