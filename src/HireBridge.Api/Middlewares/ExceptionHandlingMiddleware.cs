using FluentValidation;
using HireBridge.Domain.Common;

namespace HireBridge.Api.Middlewares;

/// <summary>
/// Mapeia ValidationException e Error para application/problem+json.
/// </summary>
public sealed class ExceptionHandlingMiddleware(RequestDelegate next, ILogger<ExceptionHandlingMiddleware> logger)
{
    public async Task InvokeAsync(HttpContext context)
    {
        try
        {
            await next(context);
        }
        catch (ValidationException ex)
        {
            logger.LogWarning("Validação falhou: {Errors}", ex.Errors.Select(e => e.ErrorMessage));
            context.Response.StatusCode = StatusCodes.Status422UnprocessableEntity;
            context.Response.ContentType = "application/problem+json";
            await context.Response.WriteAsJsonAsync(new
            {
                type = "https://docs.hirebridge.com.br/errors/validation",
                title = "Dados inválidos",
                status = 422,
                code = "VALIDATION_ERROR",
                errors = ex.Errors.GroupBy(e => e.PropertyName)
                    .ToDictionary(g => g.Key, g => g.Select(e => e.ErrorMessage).ToArray())
            });
        }
        catch (Exception ex)
        {
            logger.LogError(ex, "Erro não tratado");
            context.Response.StatusCode = StatusCodes.Status500InternalServerError;
            context.Response.ContentType = "application/problem+json";
            await context.Response.WriteAsJsonAsync(new
            {
                type = "https://docs.hirebridge.com.br/errors/internal",
                title = "Erro interno",
                status = 500,
                code = "INTERNAL_ERROR"
            });
        }
    }
}
