using HireBridge.Application.Ats.Abstractions;
using HireBridge.Application.Common;
using HireBridge.Application.Companies.Abstractions;
using HireBridge.Domain.Common;
using HireBridge.Domain.Companies;
using HireBridge.Domain.Companies.Enums;
using MediatR;

namespace HireBridge.Application.Ats.Commands.AddNote;

public sealed record AddNoteCommand(Guid UserId, Guid ApplicationId, string Body) : IRequest<Result<Guid>>;

public sealed class AddNoteHandler(
    IApplicationRepository applications,
    IMembershipService memberships,
    IUnitOfWork uow)
    : IRequestHandler<AddNoteCommand, Result<Guid>>
{
    public async Task<Result<Guid>> Handle(AddNoteCommand cmd, CancellationToken ct)
    {
        var app = await applications.GetByIdAsync(cmd.ApplicationId, ct);
        if (app is null) return Result.Failure<Guid>(Error.NotFound());
        await memberships.EnsureRoleAsync(cmd.UserId, app.CompanyId, CompanyRole.Recruiter, ct);
        app.AddNote(cmd.UserId, cmd.Body);
        await uow.SaveChangesAsync(ct);
        return Result.Success(app.Notes.Last().Id);
    }
}
