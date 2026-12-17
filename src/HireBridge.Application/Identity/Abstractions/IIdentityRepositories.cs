using HireBridge.Domain.Identity;

namespace HireBridge.Application.Identity.Abstractions;

public interface IUserRepository
{
    Task<User?> GetByIdAsync(Guid id, CancellationToken ct = default);
    Task<User?> GetByEmailAsync(string email, CancellationToken ct = default);
    Task<bool> EmailExistsAsync(string email, CancellationToken ct = default);
    Task AddAsync(User user, CancellationToken ct = default);
}

public interface ISessionRepository
{
    Task<Session?> GetByRefreshTokenHashAsync(string hash, CancellationToken ct = default);
    Task<IReadOnlyList<Session>> GetActiveByUserIdAsync(Guid userId, CancellationToken ct = default);
    Task AddAsync(Session session, CancellationToken ct = default);
    void Remove(Session session);
}

public interface IEmailTokenRepository
{
    Task<EmailToken?> GetValidAsync(Guid userId, EmailTokenKind kind, CancellationToken ct = default);
    Task<EmailToken?> GetByHashAsync(string hash, EmailTokenKind kind, CancellationToken ct = default);
    Task AddAsync(EmailToken token, CancellationToken ct = default);
    void Remove(EmailToken token);
}

public interface IConsentRepository
{
    Task AddAsync(Consent consent, CancellationToken ct = default);
    Task<IReadOnlyList<Consent>> GetByUserIdAsync(Guid userId, CancellationToken ct = default);
}

public interface ILoginAttemptRepository
{
    Task AddAsync(LoginAttempt attempt, CancellationToken ct = default);
    Task<int> CountRecentFailuresAsync(string email, TimeSpan window, CancellationToken ct = default);
}
