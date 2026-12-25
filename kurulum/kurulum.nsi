; AFİ Web Stüdyo kurulum sihirbazı. Derlemek için: npm run kurulum
; Yönetici izni istemez; program kullanıcının kendi klasörüne kurulur.
; Sınıfta sessiz kurulum: AFI-Web-Studyo-Kurulum-<sürüm>.exe /S        Sessiz kaldırma: Kaldir.exe /S (projeler kalır)
; Çıkış kodları: 0 tamam, 2 Windows çok eski, 3 stüdyo açık olduğu için yapılamadı
Unicode true
SetCompressor /SOLID lzma
SetCompressorDictSize 64
ManifestDPIAware true

!include MUI2.nsh
!include LogicLib.nsh
!include WinVer.nsh
!include FileFunc.nsh

!define AD "AFİ Web Stüdyo"
!define KLASOR "AFI Web Studyo"
!define PROGRAM "AFI Web Studyo.exe"
!define KAYIT "Software\Microsoft\Windows\CurrentVersion\Uninstall\AFIWebStudyo"

Name "${AD}"
BrandingText "${AD} ${SURUM}"
OutFile "${CIKTI}"
InstallDir "$LOCALAPPDATA\Programs\${KLASOR}"
InstallDirRegKey HKCU "${KAYIT}" "InstallLocation"
RequestExecutionLevel user
SetFont "Segoe UI" 9
ShowInstDetails nevershow
ShowUninstDetails nevershow
SetOverwrite on

VIProductVersion "${SURUM}.0"
VIFileVersion "${SURUM}.0"
VIAddVersionKey /LANG=1055 "CompanyName" "AFİ"
VIAddVersionKey /LANG=1055 "FileDescription" "${AD} kurulumu"
VIAddVersionKey /LANG=1055 "FileVersion" "${SURUM}"
VIAddVersionKey /LANG=1055 "LegalCopyright" "AFİ, 2026"
VIAddVersionKey /LANG=1055 "ProductName" "${AD}"
VIAddVersionKey /LANG=1055 "ProductVersion" "${SURUM}"

; ---------------------------------------------------------------- görünüm ve metinler
!define MUI_ICON "gorsel/simge.ico"
!define MUI_UNICON "gorsel/simge.ico"
!define MUI_HEADERIMAGE
!define MUI_HEADERIMAGE_RIGHT
!define MUI_HEADERIMAGE_BITMAP "gorsel/baslik-96.bmp"
!define MUI_HEADERIMAGE_UNBITMAP "gorsel/baslik-96.bmp"
!define MUI_WELCOMEFINISHPAGE_BITMAP "gorsel/yan-96.bmp"
!define MUI_CUSTOMFUNCTION_GUIINIT gorselSec
!define MUI_CUSTOMFUNCTION_UNGUIINIT un.gorselSec
!define MUI_ABORTWARNING
!define MUI_ABORTWARNING_TEXT "Kurulumdan çıkılsın mı?"

Var karsilama ; ilk kurulum ile güncelleme ayrı anlatılır (.onInit)
!define MUI_WELCOMEPAGE_TITLE "AFİ Web Stüdyo ${SURUM}"
!define MUI_WELCOMEPAGE_TEXT "$karsilama$\r$\n$\r$\nKurulum bir dakikadan kısa sürer. Yönetici izni ve internet gerekmez.$\r$\n$\r$\nBaşlamak için İleri'ye bas."
!insertmacro MUI_PAGE_WELCOME

!define MUI_PAGE_HEADER_TEXT "Kurulacağı klasör"
!define MUI_PAGE_HEADER_SUBTEXT "Değiştirmen gerekmiyorsa olduğu gibi bırak."
!define MUI_DIRECTORYPAGE_TEXT_TOP "Program aşağıdaki klasöre kurulur.$\r$\nProjelerin ayrı bir yerde durur; program kaldırılsa da silinmez."
!define MUI_DIRECTORYPAGE_TEXT_DESTINATION "Klasör"
!define MUI_PAGE_CUSTOMFUNCTION_LEAVE klasorUygunMu
!insertmacro MUI_PAGE_DIRECTORY

!define MUI_PAGE_HEADER_TEXT "Kuruluyor"
!define MUI_PAGE_HEADER_SUBTEXT "Yapay zekâ modelleri de kopyalanıyor; biraz sürebilir."
!define MUI_INSTFILESPAGE_FINISHHEADER_TEXT "Kurulum bitti"
!define MUI_INSTFILESPAGE_FINISHHEADER_SUBTEXT " "
!define MUI_INSTFILESPAGE_ABORTHEADER_TEXT "Kurulum yarım kaldı"
!define MUI_INSTFILESPAGE_ABORTHEADER_SUBTEXT "Kurulum dosyasını yeniden çalıştırırsan tamamlanır."
!insertmacro MUI_PAGE_INSTFILES

!define MUI_FINISHPAGE_TITLE "Stüdyo hazır"
!define MUI_FINISHPAGE_TEXT "Masaüstündeki ya da Başlat menüsündeki AFİ Web Stüdyo simgesiyle açabilirsin.$\r$\n$\r$\nKamerayı ilk açtığında izin sorulur; sorulunca izin ver."
!define MUI_FINISHPAGE_RUN "$INSTDIR\${PROGRAM}"
!define MUI_FINISHPAGE_RUN_TEXT "AFİ Web Stüdyo'yu şimdi aç"
!insertmacro MUI_PAGE_FINISH

UninstPage custom un.sor un.sorBitti
!define MUI_PAGE_HEADER_TEXT "Kaldırılıyor"
!define MUI_PAGE_HEADER_SUBTEXT " "
!define MUI_INSTFILESPAGE_FINISHHEADER_TEXT "AFİ Web Stüdyo kaldırıldı"
!define MUI_INSTFILESPAGE_FINISHHEADER_SUBTEXT " "
!undef MUI_INSTFILESPAGE_ABORTHEADER_TEXT
!undef MUI_INSTFILESPAGE_ABORTHEADER_SUBTEXT
!define MUI_INSTFILESPAGE_ABORTHEADER_TEXT "Kaldırma yarım kaldı"
!define MUI_INSTFILESPAGE_ABORTHEADER_SUBTEXT "Ayarlar > Uygulamalar bölümünden yeniden dene."
!insertmacro MUI_UNPAGE_INSTFILES

!insertmacro MUI_LANGUAGE "Turkish"

Var projeKutusu
Var projeleriSil
Var yukseltme

; ---------------------------------------------------------------- ortak işlevler
!macro ORTAK un
; Resmin ekran ölçeğine uyan boyu seçilir (%100, %125, %150, %200)
Function ${un}gorselSec
  System::Call 'user32::GetDpiForSystem() i.r0'
  ${If} $0 >= 168
    File "/oname=$PLUGINSDIR\modern-header.bmp" "gorsel/baslik-192.bmp"
    File "/oname=$PLUGINSDIR\modern-wizard.bmp" "gorsel/yan-192.bmp"
  ${ElseIf} $0 >= 132
    File "/oname=$PLUGINSDIR\modern-header.bmp" "gorsel/baslik-144.bmp"
    File "/oname=$PLUGINSDIR\modern-wizard.bmp" "gorsel/yan-144.bmp"
  ${ElseIf} $0 >= 108
    File "/oname=$PLUGINSDIR\modern-header.bmp" "gorsel/baslik-120.bmp"
    File "/oname=$PLUGINSDIR\modern-wizard.bmp" "gorsel/yan-120.bmp"
  ${EndIf}
  SetBrandingImage /IMGID=1046 /RESIZETOFIT "$PLUGINSDIR\modern-header.bmp"
FunctionEnd

; Stüdyo açıkken dosyaları değiştirilemez. Penceresi kapandıktan birkaç saniye sonra program da kapanır; o süre beklenir.
Function ${un}acikMi
  StrCpy $1 1
  ${If} ${Silent}
    StrCpy $1 16
  ${EndIf}
  yenidenBak:
  ${Do}
    System::Call 'kernel32::OpenMutexW(i 0x100000, i 0, w "Local\AFIWebStudyo") p.r0'
    ${If} $0 P= 0
      Return
    ${EndIf}
    System::Call 'kernel32::CloseHandle(p r0)'
    IntOp $1 $1 - 1
    ${If} $1 <= 0
      ${ExitDo}
    ${EndIf}
    Sleep 500
  ${Loop}
  MessageBox MB_RETRYCANCEL|MB_ICONEXCLAMATION "AFİ Web Stüdyo açık.$\r$\n$\r$\nPenceresini kapat, sonra Yeniden Dene'ye bas." /SD IDCANCEL IDCANCEL vazgec
  StrCpy $1 14
  Goto yenidenBak
  vazgec:
  SetErrorLevel 3
  Quit
FunctionEnd
!macroend
!insertmacro ORTAK ""
!insertmacro ORTAK "un."

; ---------------------------------------------------------------- kurulum
Function .onInit
  ${IfNot} ${AtLeastWin10}
    MessageBox MB_OK|MB_ICONSTOP "AFİ Web Stüdyo Windows 10 ya da 11 istiyor." /SD IDOK
    SetErrorLevel 2
    Quit
  ${EndIf}
  ReadRegStr $0 HKCU "${KAYIT}" "DisplayVersion"
  ${If} $0 == ""
    StrCpy $karsilama "Bloklarla site yap, kameraya pozunu tanıt, Arduino'nu çalıştır."
  ${ElseIf} $0 == "${SURUM}"
    StrCpy $karsilama "Bu sürüm bilgisayarında kurulu. Sürdürürsen program dosyaları yenilenir, projelerin kalır."
  ${Else}
    StrCpy $karsilama "Bilgisayarında $0 sürümü var. ${SURUM} onun yerine kurulur, projelerin kalır."
  ${EndIf}
  Call acikMi
FunctionEnd

Function klasorUygunMu
  ClearErrors
  CreateDirectory "$INSTDIR"
  FileOpen $0 "$INSTDIR\yazma-denemesi.tmp" w
  ${If} ${Errors}
    MessageBox MB_OK|MB_ICONEXCLAMATION "Bu klasöre yazılamıyor. Başka bir klasör seç ya da önerilen klasörü kullan:$\r$\n$\r$\n$LOCALAPPDATA\Programs\${KLASOR}"
    Abort
  ${EndIf}
  FileClose $0
  Delete "$INSTDIR\yazma-denemesi.tmp"
FunctionEnd

Section "AFİ Web Stüdyo"
  SetShellVarContext current

  ; Eski sürümü kendi kaldırıcısı kaldırır; projelere ve kısayollara dokunmaz
  StrCpy $yukseltme 0
  ReadRegStr $0 HKCU "${KAYIT}" "InstallLocation"
  ${If} $0 != ""
  ${AndIf} ${FileExists} "$0\Kaldir.exe"
    StrCpy $yukseltme 1
    SetDetailsPrint textonly
    DetailPrint "Eski sürüm kaldırılıyor"
    ExecWait '"$0\Kaldir.exe" /S /YUKSELTME _?=$0'
    Delete "$0\Kaldir.exe"
    RMDir "$0"
  ${EndIf}

  SetDetailsPrint textonly
  DetailPrint "Dosyalar kopyalanıyor"
  SetDetailsPrint none
  SetOutPath "$INSTDIR"
  File /r "${PAKET}/*"
  WriteUninstaller "$INSTDIR\Kaldir.exe"

  CreateShortcut "$SMPROGRAMS\${AD}.lnk" "$INSTDIR\${PROGRAM}" "" "$INSTDIR\${PROGRAM}" 0 SW_SHOWNORMAL "" "Bloklarla site, kamera ve kart projeleri"
  ${If} $yukseltme = 0
  ${OrIf} ${FileExists} "$DESKTOP\${AD}.lnk"
    CreateShortcut "$DESKTOP\${AD}.lnk" "$INSTDIR\${PROGRAM}" "" "$INSTDIR\${PROGRAM}" 0 SW_SHOWNORMAL "" "Bloklarla site, kamera ve kart projeleri"
  ${EndIf}

  WriteRegStr HKCU "${KAYIT}" "DisplayName" "${AD}"
  WriteRegStr HKCU "${KAYIT}" "DisplayVersion" "${SURUM}"
  WriteRegStr HKCU "${KAYIT}" "Publisher" "AFİ"
  WriteRegStr HKCU "${KAYIT}" "DisplayIcon" "$INSTDIR\${PROGRAM},0"
  WriteRegStr HKCU "${KAYIT}" "InstallLocation" "$INSTDIR"
  WriteRegStr HKCU "${KAYIT}" "UninstallString" '"$INSTDIR\Kaldir.exe"'
  WriteRegStr HKCU "${KAYIT}" "QuietUninstallString" '"$INSTDIR\Kaldir.exe" /S'
  WriteRegDWORD HKCU "${KAYIT}" "EstimatedSize" ${KB}
  WriteRegDWORD HKCU "${KAYIT}" "NoModify" 1
  WriteRegDWORD HKCU "${KAYIT}" "NoRepair" 1
  SetDetailsPrint textonly
  DetailPrint "Bitti"
SectionEnd

; ---------------------------------------------------------------- kaldırma
Function un.onInit
  StrCpy $projeleriSil 0
  StrCpy $yukseltme 0
  ${GetParameters} $R0
  ClearErrors
  ${GetOptions} $R0 "/YUKSELTME" $R1
  ${IfNot} ${Errors}
    StrCpy $yukseltme 1
  ${EndIf}
  Call un.acikMi
FunctionEnd

Function un.sor
  !insertmacro MUI_HEADER_TEXT "AFİ Web Stüdyo'yu kaldır" "Program bu bilgisayardan kaldırılacak."
  nsDialogs::Create 1018
  Pop $0
  ${If} $0 == error
    Abort
  ${EndIf}
  ${NSD_CreateLabel} 0 0 100% 40u "Projelerin bu bilgisayarda kalır; stüdyoyu yeniden kurarsan kaldığın yerden sürersin.$\r$\n$\r$\nBilgisayarı başkasına vereceksen projelerini de silebilirsin."
  Pop $0
  ${NSD_CreateCheckbox} 0 50u 100% 12u "Projelerimi de sil (geri getirilemez)"
  Pop $projeKutusu
  GetDlgItem $0 $HWNDPARENT 1
  SendMessage $0 ${WM_SETTEXT} 0 "STR:Kaldır"
  nsDialogs::Show
FunctionEnd

Function un.sorBitti
  ${NSD_GetState} $projeKutusu $projeleriSil
FunctionEnd

Section "Uninstall"
  SetShellVarContext current
  SetDetailsPrint textonly
  DetailPrint "Program kaldırılıyor"
  SetDetailsPrint none
  SetOutPath "$TEMP"
  !include "${LISTE}" ; yalnızca kurulan dosyalar silinir; klasördeki başka dosyalara dokunulmaz
  Delete "$INSTDIR\Kaldir.exe"
  RMDir "$INSTDIR"
  ${If} $yukseltme = 0
    Delete "$SMPROGRAMS\${AD}.lnk"
    Delete "$DESKTOP\${AD}.lnk"
    DeleteRegKey HKCU "${KAYIT}"
    ${If} $projeleriSil = 1
      RMDir /r "$LOCALAPPDATA\${KLASOR}"
    ${EndIf}
  ${EndIf}
  SetDetailsPrint textonly
  DetailPrint "Bitti"
SectionEnd
