using FluentValidation;
using HireBridge.Application.Common;
using HireBridge.Application.Identity.Abstractions;
using HireBridge.Domain.Common;
using HireBridge.Domain.Identity;
using HireBridge.Domain.Identity.Enums;
using MediatR;

namespace HireBridge.Application.Identity.Commands.RegisterCandidate;

public sealed record RegisterCandidateCommand(
    string FullName,
    string Email,
    string Password,
    string? PhoneE164,
    bool AcceptTerms,
    bool AcceptPrivacy,
    bool MarketingOptIn) : IRequest<Result<RegisterCandidateResponse>>;

public sealed record RegisterCandidateResponse(
    Guid UserId,
    string Email,
    bool EmailVerified,
    string AccessToken,
    int ExpiresIn);

public sealed class RegisterCandidateValidator : AbstractValidator<RegisterCandidateCommand>
{
    public RegisterCandidateValidator()
    {
        RuleFor(x => x.FullName).NotEmpty().MaximumLength(200);
        RuleFor(x => x.Email).NotEmpty().EmailAddress().MaximumLength(320);
        RuleFor(x => x.Password).NotEmpty().MinimumLength(10).MaximumLength(128);
        RuleFor(x => x.AcceptTerms).Equal(true).WithMessage("É necessário aceitar os termos de uso.");
        RuleFor(x => x.AcceptPrivacy).Equal(true).WithMessage("É necessário aceitar a política de privacidade.");
    }
}

public sealed class RegisterCandidateHandler(
    IUserRepository users,
    IConsentRepository consents,
    IEmailTokenRepository emailTokens,
    ISessionRepository sessions,
    IPasswordHasher passwordHasher,
    IAccessTokenService accessTokens,
    IRefreshTokenService refreshTokens,
    IEmailSender emailSender,
    IUnitOfWork uow)
    : IRequestHandler<RegisterCandidateCommand, Result<RegisterCandidateResponse>>
{
    public async Task<Result<RegisterCandidateResponse>> Handle(RegisterCandidateCommand cmd, CancellationToken ct)
    {
        if (await users.EmailExistsAsync(cmd.Email, ct))
            return Result.Failure<RegisterCandidateResponse>(Error.Conflict("EMAIL_ALREADY_EXISTS", "E-mail já cadastrado."));

        var passwordHash = passwordHasher.Hash(cmd.Password);
        var user = User.CreateCandidate(cmd.FullName, cmd.Email, passwordHash, cmd.PhoneE164);

        await users.AddAsync(user, ct);

        // Consentimentos (LGPD)
        await consents.AddAsync(Consent.Create(user.Id, ConsentType.Terms, "1.0", cmd.AcceptTerms, null, null), ct);
        await consents.AddAsync(Consent.Create(user.Id, ConsentType.Privacy, "1.0", cmd.AcceptPrivacy, null, null), ct);
        if (cmd.MarketingOptIn)
            await consents.AddAsync(Consent.Create(user.Id, ConsentType.Marketing, "1.0", true, null, null), ct);

        // Token de verificação (24h)
        var verificationToken = refreshTokens.Create(); // token opaco aleatório
        var tokenHash = refreshTokens.Hash(verificationToken);
        await emailTokens.AddAsync(EmailToken.Create(user.Id, EmailTokenKind.VerifyEmail, tokenHash, DateTime.UtcNow.AddHours(24)), ct);

        // Sessão + tokens
        var refreshToken = refreshTokens.Create();
        var session = Session.Create(user.Id, refreshTokens.Hash(refreshToken), DateTime.UtcNow.AddDays(7), null, null);
        await sessions.AddAsync(session, ct);

        await uow.SaveChangesAsync(ct);

        await emailSender.SendVerificationEmailAsync(user.Email, user.FullName, verificationToken, ct);

        var accessToken = accessTokens.CreateAccessToken(user.Id, user.Email, "candidate", null, false, session.Id);

        return Result.Success(new RegisterCandidateResponse(user.Id, user.Email, false, accessToken, 900));
    }
}
