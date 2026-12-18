using FluentValidation;
using HireBridge.Application.Common;
using HireBridge.Application.Companies.Abstractions;
using HireBridge.Domain.Common;
using HireBridge.Domain.Companies;
using HireBridge.Domain.Companies.Enums;
using MediatR;

namespace HireBridge.Application.Companies.Commands.AddAddress;

public sealed record AddAddressCommand(
    Guid UserId,
    Guid CompanyId,
    string Label,
    string Zipcode,
    string Street,
    string? Number,
    string? Complement,
    string? District,
    string City,
    string State,
    string Country,
    bool IsPrimary) : IRequest<Result<AddAddressResponse>>;

public sealed record AddAddressResponse(Guid Id, decimal? Latitude, decimal? Longitude);

public sealed class AddAddressValidator : AbstractValidator<AddAddressCommand>
{
    public AddAddressValidator()
    {
        RuleFor(x => x.Zipcode).NotEmpty().Length(8, 9);
        RuleFor(x => x.Street).NotEmpty().MaximumLength(200);
        RuleFor(x => x.City).NotEmpty().MaximumLength(120);
        RuleFor(x => x.State).NotEmpty().Length(2);
    }
}

public sealed class AddAddressHandler(
    ICompanyAddressRepository addresses,
    IMembershipService membership,
    IGeocodingService geocoding,
    IUnitOfWork uow)
    : IRequestHandler<AddAddressCommand, Result<AddAddressResponse>>
{
    public async Task<Result<AddAddressResponse>> Handle(AddAddressCommand cmd, CancellationToken ct)
    {
        await membership.EnsureRoleAsync(cmd.UserId, cmd.CompanyId, CompanyRole.Admin, ct);

        var address = CompanyAddress.Create(
            cmd.CompanyId, cmd.Zipcode, cmd.Street, cmd.Number, cmd.Complement, cmd.District,
            cmd.City, cmd.State, cmd.Country, cmd.IsPrimary, cmd.Label);

        var fullAddress = $"{cmd.Street}, {cmd.Number ?? "s/n"}, {cmd.District ?? ""}, {cmd.City}, {cmd.State}, {cmd.Zipcode}, Brasil";
        var point = await geocoding.GeocodeAsync(fullAddress, ct);
        if (point is not null)
            address.SetGeocoding(point.Latitude, point.Longitude);

        await addresses.AddAsync(address, ct);
        await uow.SaveChangesAsync(ct);

        return Result.Success(new AddAddressResponse(address.Id, address.Latitude, address.Longitude));
    }
}
