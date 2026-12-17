using HireBridge.Infrastructure.Configuration;
using HireBridge.Worker;

DotEnvLoader.Load();

var builder = Host.CreateApplicationBuilder(args);

builder.Services.AddHostedService<WorkerPlaceholder>();

var host = builder.Build();

host.Run();
