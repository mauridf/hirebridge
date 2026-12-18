using HireBridge.Application.Candidates.Abstractions;
using HireBridge.Application.Common;
using HireBridge.Domain.Candidates;
using HireBridge.Domain.Common;
using MediatR;

namespace HireBridge.Application.Candidates.Commands.ManageCertificationsAndProjects;

public sealed record CreateCertificationCommand(Guid UserId, string Name, string? Issuer, DateOnly? IssueDate, DateOnly? ExpiryDate, string? CredentialUrl) : IRequest<Result<Guid>>;

public sealed class CreateCertificationHandler(ICandidateCertificationRepository certs, IUnitOfWork uow)
    : IRequestHandler<CreateCertificationCommand, Result<Guid>>
{
    public async Task<Result<Guid>> Handle(CreateCertificationCommand cmd, CancellationToken ct)
    {
        var cert = CandidateCertification.Create(cmd.UserId, cmd.Name, cmd.Issuer, cmd.IssueDate, cmd.ExpiryDate, cmd.CredentialUrl);
        await certs.AddAsync(cert, ct);
        await uow.SaveChangesAsync(ct);
        return Result.Success(cert.Id);
    }
}

public sealed record DeleteCertificationCommand(Guid UserId, Guid Id) : IRequest<Result>;
public sealed class DeleteCertificationHandler(ICandidateCertificationRepository certs, IUnitOfWork uow)
    : IRequestHandler<DeleteCertificationCommand, Result>
{
    public async Task<Result> Handle(DeleteCertificationCommand cmd, CancellationToken ct)
    {
        var cert = (await certs.ListByUserAsync(cmd.UserId, ct)).FirstOrDefault(c => c.Id == cmd.Id);
        if (cert is null) return Result.Failure(Error.NotFound());
        certs.Remove(cert);
        await uow.SaveChangesAsync(ct);
        return Result.Success();
    }
}

public sealed record CreateProjectCommand(Guid UserId, string Name, string? Description, string? Url, string[] Stack, DateOnly? StartDate, DateOnly? EndDate) : IRequest<Result<Guid>>;

public sealed class CreateProjectHandler(ICandidateProjectRepository projects, IUnitOfWork uow)
    : IRequestHandler<CreateProjectCommand, Result<Guid>>
{
    public async Task<Result<Guid>> Handle(CreateProjectCommand cmd, CancellationToken ct)
    {
        var proj = CandidateProject.Create(cmd.UserId, cmd.Name, cmd.Description, cmd.Url, cmd.Stack, cmd.StartDate, cmd.EndDate);
        await projects.AddAsync(proj, ct);
        await uow.SaveChangesAsync(ct);
        return Result.Success(proj.Id);
    }
}

public sealed record DeleteProjectCommand(Guid UserId, Guid Id) : IRequest<Result>;
public sealed class DeleteProjectHandler(ICandidateProjectRepository projects, IUnitOfWork uow)
    : IRequestHandler<DeleteProjectCommand, Result>
{
    public async Task<Result> Handle(DeleteProjectCommand cmd, CancellationToken ct)
    {
        var proj = (await projects.ListByUserAsync(cmd.UserId, ct)).FirstOrDefault(p => p.Id == cmd.Id);
        if (proj is null) return Result.Failure(Error.NotFound());
        projects.Remove(proj);
        await uow.SaveChangesAsync(ct);
        return Result.Success();
    }
}
