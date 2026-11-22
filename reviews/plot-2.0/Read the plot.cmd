@echo off
rem Opens the plot reader: DEPTH.md as a book, with its pictures, a bookmark and three marker pens.
rem Leave the window that opens running while you read. Close it to stop the reader.
title Plot reader - leave open while you read
cd /d "%~dp0"
node tools\reader\server.mjs --open
if errorlevel 1 pause
