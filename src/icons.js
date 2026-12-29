const paths = {
  style:'M3 7l9-5 9 5-9 5zM3 12l9 5 9-5M3 17l9 5 9-5',
  undo:'M9 5 3 11l6 6M3 11h12a6 6 0 0 1 6 6v2',
  redo:'M15 5l6 6-6 6M21 11H9a6 6 0 0 0-6 6v2',
  expand:'M3 9V3h6m6 0h6v6m0 6v6h-6M3 15v6h6',
  shrink:'M9 3v6H3m18 0h-6V3m6 12h-6v6M3 15h6v6',
  export:'M12 15V2m-5 5 5-5 5 5M7 11H4v10h16V11h-3',
  prev:'M15 5l-7 7 7 7', next:'M9 5l7 7-7 7',
  center:'M12 2v5m0 10v5M2 12h5m10 0h5M19 12a7 7 0 1 0-14 0 7 7 0 1 0 14 0M12 12h.01',
  play:'M6 4l14 8-14 8z', pause:'M8 5v14m8-14v14',
  compare:'M3 5h18v14H3zM12 2v20m3-12 3-3m-3 9 4-4',
  worlds:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M2 12h20M12 2c6 6 6 14 0 20-6-6-6-14 0-20z',
  light:'M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M19 5l-1.5 1.5m-11 11L5 19M17 12a5 5 0 1 0-10 0 5 5 0 1 0 10 0',
  brush:'M9 13 19 3a2 2 0 0 1 3 3L12 16zM9 13c-6-2-3 5-7 7 5 2 10 1 10-4',
  code:'M7 7l-5 5 5 5m10-10 5 5-5 5m-3-14-4 18',
  close:'M6 6l12 12M6 18 18 6', plus:'M12 4v16M4 12h16',
  save:'M5 3h12l4 4v14H3V3zM8 3v6h8V3M8 21v-7h8v7',
  folder:'M3 19V5h7l2 2h9v3M3 19l3-8h16l-3 8z',
  image:'M3 4h18v16H3zM3 18l10-9 8 8M8 9h.1',
  glow:'M12 2c1 7 3 9 10 10-7 1-9 3-10 10-1-7-3-9-10-10 7-1 9-3 10-10z',
  mist:'M3 7h13m-9 5h14M3 17h15',erase:'M11 20H8l-6-6L14 2l8 8-10 10h10M7 9l8 8',
  look:'M2 12q10-15 20 0-10 15-20 0M15 12a3 3 0 1 0-6 0 3 3 0 1 0 6 0'
}
export const icon = key => `<svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[key]}"/></svg>`
