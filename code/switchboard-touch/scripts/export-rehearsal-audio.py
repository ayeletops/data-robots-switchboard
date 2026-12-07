#!/usr/bin/env python3
"""Rebuild original synthetic Hebrew samples with installed macOS Carmit.
Python3.9+ standard library; macOS say/afconvert. No accounts or downloads.
"""
from pathlib import Path
import concurrent.futures, re, subprocess, wave

APP=Path(__file__).resolve().parents[1]
PROJECT=APP.parents[1]
OUT=APP/'public/audio'
WORK=PROJECT/'work/rehearsal-audio'
OUT.mkdir(parents=True,exist_ok=True)
WORK.mkdir(parents=True,exist_ok=True)
rows=re.findall(r"category:'([^']+)',text:'([^']+)'",(APP/'public/console.js').read_text())

def render(row):
 category,copy=row
 aiff=WORK/(category+'.aiff');wav=OUT/('demo-'+category+'.wav')
 subprocess.run(['/usr/bin/say','-v','Carmit','-o',str(aiff),copy],check=True,capture_output=True)
 subprocess.run(['/usr/bin/afconvert','-f','WAVE','-d','LEI16@22050','-c','1',str(aiff),str(wav)],check=True,capture_output=True)
 with wave.open(str(wav)) as w:
  duration=w.getnframes()/w.getframerate()
  if duration<.4:raise RuntimeError('Speech service returned empty audio; allow local macOS speech access and retry.')
 return category,round(duration,2)

with concurrent.futures.ThreadPoolExecutor(max_workers=2) as pool:
 for category,duration in pool.map(render,rows):print(category,duration,'seconds',flush=True)
