using System.Text;
using System.Text.Json;
using System.Text.Json.Nodes;

namespace HireBridge.Api.Middlewares;

/// <summary>
/// Remove bytes NUL (0x00) de query string, route values e corpo JSON antes da
/// execução dos endpoints. O PostgreSQL rejeita 0x00 em colunas text/varchar/jsonb
/// (erro 22021: invalid byte sequence for encoding "UTF8": 0x00), portanto a
/// sanitização central evita respostas 500 em qualquer rota.
/// </summary>
public sealed class NulSanitizationMiddleware(RequestDelegate next)
{
    public async Task InvokeAsync(HttpContext context)
    {
        SanitizeQuery(context);
        SanitizeRouteValues(context);
        await SanitizeJsonBodyAsync(context);
        await next(context);
    }

    private static void SanitizeQuery(HttpContext context)
    {
        var query = context.Request.Query;
        if (query.Count == 0) return;

        var changed = false;
        var pairs = new List<KeyValuePair<string, string?>>();

        foreach (var (key, values) in query)
        {
            var cleanKey = key.Replace("\0", string.Empty);
            if (!string.Equals(cleanKey, key, StringComparison.Ordinal)) changed = true;

            foreach (var value in values)
            {
                if (value is null)
                {
                    pairs.Add(new KeyValuePair<string, string?>(cleanKey, null));
                    continue;
                }

                var cleanValue = value.Replace("\0", string.Empty);
                if (!string.Equals(cleanValue, value, StringComparison.Ordinal)) changed = true;
                pairs.Add(new KeyValuePair<string, string?>(cleanKey, cleanValue));
            }
        }

        if (!changed) return;

        var sb = new StringBuilder();
        foreach (var (key, value) in pairs)
        {
            sb.Append(sb.Length == 0 ? '?' : '&');
            sb.Append(Uri.EscapeDataString(key));
            if (value is not null)
            {
                sb.Append('=');
                sb.Append(Uri.EscapeDataString(value));
            }
        }

        context.Request.QueryString = new QueryString(sb.ToString());
    }

    private static void SanitizeRouteValues(HttpContext context)
    {
        var routeValues = context.Request.RouteValues;
        if (routeValues.Count == 0) return;

        foreach (var key in routeValues.Keys.ToList())
        {
            if (routeValues[key] is string value && value.Contains('\0'))
                routeValues[key] = value.Replace("\0", string.Empty);
        }
    }

    private static async Task SanitizeJsonBodyAsync(HttpContext context)
    {
        if (context.Request.ContentLength == 0) return;

        var contentType = context.Request.ContentType;
        if (string.IsNullOrEmpty(contentType) ||
            !contentType.Contains("json", StringComparison.OrdinalIgnoreCase))
            return;

        if (!context.Request.Body.CanRead) return;

        context.Request.EnableBuffering();

        string raw;
        using (var reader = new StreamReader(context.Request.Body, Encoding.UTF8, detectEncodingFromByteOrderMarks: false, leaveOpen: true))
        {
            raw = await reader.ReadToEndAsync(context.RequestAborted);
        }
        context.Request.Body.Position = 0;

        // Caminho rápido: nenhum NUL literal nem escape \u0000 no corpo.
        if (raw.IndexOf('\0') < 0 && raw.IndexOf("\\u0000", StringComparison.OrdinalIgnoreCase) < 0)
            return;

        byte[]? newBody = null;
        try
        {
            var node = JsonNode.Parse(raw);
            if (node is not null && SanitizeNode(node))
                newBody = Encoding.UTF8.GetBytes(node.ToJsonString());
        }
        catch (JsonException)
        {
            // JSON inválido: deixa o model binding responder 400 (BadHttpRequestException).
            return;
        }

        if (newBody is null) return;

        context.Request.Body = new MemoryStream(newBody);
        context.Request.ContentLength = newBody.Length;
    }

    private static bool SanitizeNode(JsonNode? node)
    {
        var changed = false;
        switch (node)
        {
            case JsonObject obj:
                foreach (var property in obj.ToList())
                {
                    var cleanKey = property.Key.Replace("\0", string.Empty);
                    if (!string.Equals(cleanKey, property.Key, StringComparison.Ordinal))
                    {
                        obj.Remove(property.Key);
                        obj[cleanKey] = property.Value;
                        changed = true;
                    }
                }

                foreach (var property in obj.ToList())
                    changed |= SanitizeNode(property.Value);
                break;

            case JsonArray array:
                foreach (var item in array.ToList())
                    changed |= SanitizeNode(item);
                break;

            case JsonValue value when value.TryGetValue<string>(out var text) && text.Contains('\0'):
                value.ReplaceWith(text.Replace("\0", string.Empty));
                changed = true;
                break;
        }

        return changed;
    }
}
