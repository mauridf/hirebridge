using FluentValidation;
using HireBridge.Application.Candidates.Abstractions;
using HireBridge.Application.Common;
using HireBridge.Domain.Candidates;
using HireBridge.Domain.Common;
using MediatR;

namespace HireBridge.Application.Candidates.Commands.UpdatePersonalData;

public sealed record UpdatePersonalDataCommand(
    Guid UserId,
    string? Headline,
    string? Summary,
    DateOnly? BirthDate,
    string? Pronouns,
    string? Zipcode,
    string? Street,
    string? Number,
    string? Complement,
    string? District,
    string? City,
    string? State,
    string? Country,
    string? LinkedinUrl,
    string? GithubUrl,
    string? PortfolioUrl,
    string? WebsiteUrl) : IRequest<Result>;

public sealed class UpdatePersonalDataValidator : AbstractValidator<UpdatePersonalDataCommand>
{
    public UpdatePersonalDataValidator()
    {
        RuleFor(x => x.Headline).MaximumLength(200);
        RuleFor(x => x.Summary).MaximumLength(2000);
        RuleFor(x => x.Zipcode).MaximumLength(9);
        RuleFor(x => x.State).Length(2).When(x => !string.IsNullOrWhiteSpace(x.State));
    }
}

public sealed class UpdatePersonalDataHandler(
    ICandidateProfileRepository profiles,
    IUnitOfWork uow)
    : IRequestHandler<UpdatePersonalDataCommand, Result>
{
    public async Task<Result> Handle(UpdatePersonalDataCommand cmd, CancellationToken ct)
    {
        var profile = await profiles.GetByUserIdAsync(cmd.UserId, ct);
        if (profile is null)
        {
            profile = CandidateProfile.Create(cmd.UserId);
            await profiles.AddAsync(profile, ct);
        }

        profile.UpdatePersonal(cmd.Headline, cmd.Summary, cmd.BirthDate, cmd.Pronouns, cmd.Zipcode,
            cmd.Street, cmd.Number, cmd.Complement, cmd.District, cmd.City, cmd.State, cmd.Country,
            cmd.LinkedinUrl, cmd.GithubUrl, cmd.PortfolioUrl, cmd.WebsiteUrl);

        await uow.SaveChangesAsync(ct);
        return Result.Success();
    }
}
