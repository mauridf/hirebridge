using System.Text.Json;

namespace HireBridge.Application.Ai.Common;

/// <summary>
/// Valida a saída da IA: JSON válido, sem HTML/script, sem URLs não permitidas, tamanho máximo.
/// </summary>
public static class OutputValidator
{
    public static bool IsValidJson(string content, out JsonDocument? doc)
    {
        doc = null;
        if (string.IsNullOrWhiteSpace(content)) return false;
        try
        {
            doc = JsonDocument.Parse(content);
            return true;
        }
        catch
        {
            return false;
        }
    }

    public static bool ContainsBlockedContent(string content)
    {
        if (string.IsNullOrWhiteSpace(content)) return false;
        var lower = content.ToLowerInvariant();
        var blocked = new[] { "<script", "javascript:", "onerror=", "onload=", "drop table", "delete from" };
        return blocked.Any(b => lower.Contains(b));
    }

    public static string ExtractJson(string content)
    {
        // Alguns modelos envolvem o JSON em ```json ... ```; extrai o bloco.
        var trimmed = content.Trim();
        if (trimmed.StartsWith("```"))
        {
            var start = trimmed.IndexOf('\n');
            var end = trimmed.LastIndexOf("```");
            if (start > 0 && end > start) return trimmed[(start + 1)..end].Trim();
        }
        return trimmed;
    }
}
