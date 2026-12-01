@echo off
setlocal enableextensions enabledelayedexpansion 

taskkill /F /IM pega_producer_service.exe

:START
Set COUNTER=0
Set CYCLES=3

:Cycle
for /L %%B in (1,1,1) do (
set /A COUNTER = COUNTER+1
echo Round: !COUNTER!

for /f "tokens=1-3 delims=/ " %%a in ('date /t') do (set log_date=%%a-%%b-%%c)

set hour=!time:~0,2!
set min=!time:~3,2!
set secs=!time:~6,2!
set ms=!time:~9,2!
set log_time=!hour!-!min!-!secs!-!ms!

TestProducer.exe 100 1000 10 10240 > TestProducer_!log_date!_!log_time!.log

timeout /t 10
)

if %COUNTER% EQU %Cycles% goto Pass
if NOT %COUNTER% EQU %Cycles% goto Cycle

:Pass
echo SELECT COUNT(*) FROM messages | sqlite3.exe .\messages.db > DB.log
TestProducer.exe 1 1000 1 10240 0 true > TestProducer_End.log

endlocal
pause