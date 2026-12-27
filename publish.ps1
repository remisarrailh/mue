[CmdletBinding(SupportsShouldProcess)]
param(
    [Parameter(Mandatory)]
    [ValidateNotNullOrEmpty()]
    [string]$Message,

    [string]$Repo = $PSScriptRoot,
    [string]$Remote = 'origin'
)

$ErrorActionPreference = 'Stop'

function Invoke-PublishCommand {
    param([string]$Program, [string[]]$Arguments)
    & $Program @Arguments
    if ($LASTEXITCODE -ne 0) {
        throw "$Program a echoue (code $LASTEXITCODE)."
    }
}

Push-Location -LiteralPath $Repo
try {
    $root = Invoke-PublishCommand git @('rev-parse', '--show-toplevel')
    Set-Location -LiteralPath $root
    if (-not (Test-Path -LiteralPath 'build.mjs' -PathType Leaf)) {
        throw 'Ce depot ne contient pas build.mjs.'
    }
    $branch = Invoke-PublishCommand git @('symbolic-ref', '--short', 'HEAD')
    $destination = Invoke-PublishCommand git @('remote', 'get-url', '--push', $Remote)

    Write-Host "Branche $branch vers $destination"
    Invoke-PublishCommand git @('status', '--short')
    if (-not $PSCmdlet.ShouldProcess("$Remote/$branch", 'Compiler, committer les changements et pousser')) {
        return
    }

    Invoke-PublishCommand node @('build.mjs')
    Invoke-PublishCommand node @('build.mjs', '--check')
    Invoke-PublishCommand git @('diff', '--check')
    Invoke-PublishCommand git @('add', '--all')
    Invoke-PublishCommand git @('diff', '--cached', '--check')
    $staged = Invoke-PublishCommand git @('diff', '--cached', '--name-only')
    if ($staged) {
        Invoke-PublishCommand git @('commit', '-m', $Message)
    } else {
        Write-Host 'Aucun changement a committer. Les commits locaux seront pousses.'
    }
    Invoke-PublishCommand git @('push', $Remote, "HEAD:refs/heads/$branch")
} finally {
    Pop-Location
}
