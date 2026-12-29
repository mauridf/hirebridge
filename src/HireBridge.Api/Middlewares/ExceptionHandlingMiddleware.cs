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
        catch (OperationCanceledException) when (context.RequestAborted.IsCancellationRequested)
        {
            // Cliente desconectou/cancelou (ex.: timeout do cliente ou encerramento do runner).
            // Não é erro do servidor: não escreve 500.
            logger.LogInformation("Requisição cancelada pelo cliente: {Method} {Path}",
                context.Request.Method, context.Request.Path);
            if (!context.Response.HasStarted)
                context.Response.StatusCode = 499; // Client Closed Request
        }
        catch (BadHttpRequestException ex)
        {
            // Parâmetros de rota/query/body inválidos (ex.: int inválido, JSON malformado)
            var status = ex.StatusCode is >= 400 and < 500 ? ex.StatusCode : StatusCodes.Status400BadRequest;
            logger.LogWarning("Requisição inválida ({Status}): {Message}", status, ex.Message);
            context.Response.StatusCode = status;
            context.Response.ContentType = "application/problem+json";
            await context.Response.WriteAsJsonAsync(new
            {
                type = "https://docs.hirebridge.com.br/errors/bad-request",
                title = "Requisição inválida",
                status,
                code = "BAD_REQUEST",
                detail = "Parâmetros ou corpo da requisição inválidos."
            });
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
        catch (UnauthorizedAccessException ex)
        {
            var code = ex.Message.StartsWith("TENANT_FORBIDDEN") ? "TENANT_FORBIDDEN" : "FORBIDDEN";
            logger.LogWarning("Acesso negado: {Code}", code);
            context.Response.StatusCode = StatusCodes.Status403Forbidden;
            context.Response.ContentType = "application/problem+json";
            await context.Response.WriteAsJsonAsync(new
            {
                type = "https://docs.hirebridge.com.br/errors/forbidden",
                title = "Acesso negado",
                status = 403,
                code
            });
        }
        catch (Exception ex)
        {
            logger.LogError(ex, "Erro não tratado");
            if (context.Response.HasStarted)
                return;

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
