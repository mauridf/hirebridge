namespace HireBridge.Domain.Common;

/// <summary>
/// Erro de domínio com código estável (alinhado ao catálogo de erros da API_REFERENCE seção 26).
/// </summary>
public sealed record Error(string Code, string Message)
{
    public static readonly Error None = new(string.Empty, string.Empty);

    public static Error Validation(string message, string code = "VALIDATION_ERROR")
        => new(code, message);

    public static Error NotFound(string code = "NOT_FOUND", string message = "Recurso não encontrado.")
        => new(code, message);

    public static Error Forbidden(string code = "FORBIDDEN", string message = "Sem permissão.")
        => new(code, message);

    public static Error Conflict(string code, string message)
        => new(code, message);

    public static Error Unauthorized(string code = "AUTH_INVALID_CREDENTIALS", string message = "Credenciais inválidas.")
        => new(code, message);
}
