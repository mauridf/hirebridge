namespace HireBridge.Application.Resumes.Common;

public interface IResumeBuilder
{
    /// <summary>
    /// Monta o conteúdo do currículo a partir do perfil do candidato.
    /// </summary>
    Task<ResumeContent> BuildFromProfileAsync(Guid userId, string? fullName, string? email, CancellationToken ct = default);
}
