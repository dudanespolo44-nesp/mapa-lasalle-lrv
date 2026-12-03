# Gera brasões PLACEHOLDER (16x16 px, pixel art) em assets/brasoes/ a partir de cursos.json.
# Troque os arquivos pelos brasões oficiais (com autorização da instituição) mantendo o nome = código do curso.
# Uso: powershell -ExecutionPolicy Bypass -File tools\gerar-brasoes.ps1
Add-Type -AssemblyName System.Drawing
$raiz = Split-Path -Parent $PSScriptRoot
$cursos = Get-Content (Join-Path $raiz 'cursos.json') -Raw -Encoding UTF8 | ConvertFrom-Json
$pasta = Join-Path $raiz 'assets\brasoes'
New-Item -ItemType Directory -Force $pasta | Out-Null

# Largura do escudo por linha (linhas 1..14): coluna inicial e final
$linhas = @{ 1=@(2,13); 2=@(1,14); 3=@(1,14); 4=@(1,14); 5=@(1,14); 6=@(1,14); 7=@(1,14); 8=@(1,14); 9=@(2,13); 10=@(3,12); 11=@(4,11); 12=@(5,10); 13=@(6,9); 14=@(7,8) }

$emblemas = @(
  @('..XX..','..XX..','XXXXXX','XXXXXX','..XX..','..XX..'),
  @('..XX..','.XXXX.','XXXXXX','XXXXXX','.XXXX.','..XX..'),
  @('XXXXXX','......','XXXXXX','......','XXXXXX','......'),
  @('.XXXX.','XXXXXX','XXXXXX','XXXXXX','XXXXXX','.XXXX.'),
  @('..XX..','.XXXX.','.XXXX.','XXXXXX','XXXXXX','XXXXXX'),
  @('X....X','.X..X.','..XX..','..XX..','..XX..','..XX..')
)

function Cor($hex) { [System.Drawing.ColorTranslator]::FromHtml($hex) }
function DentroEscudo($x, $y) { $l = $linhas[$y]; return ($null -ne $l -and $x -ge $l[0] -and $x -le $l[1]) }

$i = 0
foreach ($c in $cursos) {
  $fundo = Cor $c.cores[0]; $detalhe = Cor $c.cores[1]; $contorno = Cor '#111827'
  $bmp = New-Object System.Drawing.Bitmap 16, 16, ([System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
  $emb = $emblemas[$i % $emblemas.Count]
  for ($y = 0; $y -lt 16; $y++) {
    for ($x = 0; $x -lt 16; $x++) {
      if (DentroEscudo $x $y) {
        $borda = -not ((DentroEscudo ($x-1) $y) -and (DentroEscudo ($x+1) $y) -and (DentroEscudo $x ($y-1)) -and (DentroEscudo $x ($y+1)))
        $cor = if ($borda) { $detalhe } else { $fundo }
        $ex = $x - 5; $ey = $y - 4
        if (-not $borda -and $ex -ge 0 -and $ex -lt 6 -and $ey -ge 0 -and $ey -lt 6 -and $emb[$ey][$ex] -eq 'X') { $cor = $detalhe }
        $bmp.SetPixel($x, $y, $cor)
      } else {
        $viz = (DentroEscudo ($x-1) $y) -or (DentroEscudo ($x+1) $y) -or (DentroEscudo $x ($y-1)) -or (DentroEscudo $x ($y+1))
        if ($viz) { $bmp.SetPixel($x, $y, $contorno) }
      }
    }
  }
  $arq = Join-Path $pasta ($c.codigo + '.png')
  $bmp.Save($arq, [System.Drawing.Imaging.ImageFormat]::Png); $bmp.Dispose()
  "gerado: $arq"
  $i++
}
