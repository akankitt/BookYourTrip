@echo off
echo --- Starting dependency installation for all services and apps ---

REM List of all directories with a package.json
set "directories=apps\web-buyer apps\web-provider services\agent services\api-gateway services\auth services\booking services\payment services\pricing services\provider services\search services\user"

REM Root directory install for concurrently
echo Installing root dependencies...
call npm install

REM Loop through each directory
for %%d in (%directories%) do (
    echo.
    echo --- Installing dependencies in: %%d ---
    pushd %%d && (
        call npm install
        popd
    )
)

echo.
echo --- All installations complete! ---