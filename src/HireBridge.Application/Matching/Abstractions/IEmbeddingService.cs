namespace HireBridge.Application.Matching.Abstractions;

public interface IEmbeddingService
{
    Task<float[]?> GenerateAsync(string text, CancellationToken ct = default);
    Task<IReadOnlyList<float[]?>> GenerateBatchAsync(IEnumerable<string> texts, CancellationToken ct = default);
}
