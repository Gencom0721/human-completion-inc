// 16-unit monochrome sprites. All contours are laid out on the native pixel grid.
const paths={
 sound:'M1 6h3V5h1V4h1V3h2v10H6v-1H5v-1H4v-1H1zM10 5h1v1h1v4h-1v1h-1zM12 2h1v1h1v2h1v6h-1v2h-1v1h-1v-2h1v-2h1V6h-1V4h-1z',
 mute:'M1 6h3V5h1V4h1V3h2v10H6v-1H5v-1H4v-1H1zM10 6h1V5h1v2h1V5h1v1h1v1h-1v2h1v1h-1v1h-1V9h-1v2h-1v-1h-1V9h1V7h-1z',
 settings:'M6 1h4v2h2V2h1v1h1v1h-1v2h2v4h-2v2h1v1h-1v1h-1v-1h-2v2H6v-2H4v1H3v-1H2v-1h1v-2H1V6h2V4H2V3h1V2h1v1h2zM6 5v1H5v4h1v1h4v-1h1V6h-1V5z',
 order:'M5 2V1h6v1h2v1h1v12H2V3h1V2zm2 0v1h2V2zM4 4v9h8V4h-1v1H5V4zm1 3h6v1H5zm0 3h4v1H5z',
 infinity:'M2 4h4v1h1v1h2V5h1V4h4v1h1v1h1v4h-1v1h-1v1h-4v-1H9v-1H7v1H6v1H2v-1H1v-1H0V6h1V5h1zm1 2v1H2v2h1v1h2V9h1V7H5V6zm8 0v1h-1v2h1v1h2V9h1V7h-1V6z',
 flask:'M5 1h6v2h-1v3h1v1h1v2h1v1h1v2h1v2h-1v1H2v-1H1v-2h1v-2h1V9h1V7h1V6h1V3H5zm2 2v4H6v2H5v1h6V9h-1V7H9V3zM5 11v1H4v1h2v-2zm3 1v1h1v-1z',
 book:'M1 2h6v1h2V2h6v11h-5v1H6v-1H1zm2 2v7h3v1h1V5H6V4zm7 0v1H9v7h1v-1h3V4z',
 trophy:'M3 2h10v1h3v5h-1v1h-3v1h-1v1H9v2h3v2H4v-2h3v-2H5v-1H4V9H1V8H0V3h3zm-2 3v2h1v1h1V5zm12 0v3h1V7h1V5zM5 4v3h1V4z',
 play:'M4 2h2v1h2v1h1v1h2v1h1v1h2v2h-2v1h-1v1H9v1H8v1H6v1H4z',
 pause:'M3 2h4v12H3zm6 0h4v12H9z',stop:'M3 3h10v10H3z',
 go:'M4 2h3v2h2v2h2v1h1v2h-1v1H9v2H7v2H4v-2h2v-2h2V9h1V7H8V6H6V4H4z',
 back:'M7 2h2v2H8v1H7v1H6v1h9v2H6v1h1v1h1v1h1v2H7v-1H6v-1H5v-1H4v-1H3V9H2V8H1V7h2V6h1V5h1V4h1V3h1z',
 close:'M3 2h1v1h1v1h1v1h1v1h2V5h1V4h1V3h1V2h1v1h1v1h-1v1h-1v1h-1v1h-1v2h1v1h1v1h1v1h1v1h-1v1h-1v-1h-1v-1h-1v-1H9v-1H7v1H6v1H5v1H4v1H3v-1H2v-1h1v-1h1v-1h1V9h1V7H5V6H4V5H3V4H2V3h1z',
 people:'M6 1h4v1h1v4h-1v1H6V6H5V2h1zM5 8h6v1h2v1h1v5H2v-5h1V9h2z',
 plant:'M1 1h3v6l4-2v3l6-3v9H1zm2 9v2h2v-2zm4 0v2h2v-2zm4 0v2h2v-2z',
 time:'M5 1h6v1h2v2h2v8h-2v2h-2v1H5v-1H3v-2H1V4h2V2h2zm0 2v1H4v1H3v6h1v1h1v1h6v-1h1v-1h1V5h-1V4h-1V3zM7 4h2v4h2v2H7z',
 coin:'M5 1h6v1h2v2h2v8h-2v2h-2v1H5v-1H3v-2H1V4h2V2h2zm1 3v1H5v6h1v1h5v-2H7V6h4V4z',
 belt:'M2 5h12v1h1v1h1v4h-1v1h-1v1H2v-1H1v-1H0V7h1V6h1zm0 2v4h12V7zm1 1h2v2H3zm4 0h2v2H7zm4 0h2v2h-2zM5 1h5v3H5z',
 rotate:'M5 1h5v1h2v2h1V2h2v6H9V6h2V5h-1V4H9V3H5v1H4v1H3v5h1v1h1v1h6v-1h2v2h-2v1H4v-1H3v-1H2v-2H1V5h1V3h1V2h2z',
 trash:'M6 1h4v2h4v2H2V3h4zM3 6h10v8h-1v1H4v-1H3zm2 1v6h1V7zm5 0v6h1V7z',
 undo:'M5 1h2v4h5v1h2v2h1v4h-1v2h-2v1H8v-2h3v-1h1v-1h1V9h-1V8h-1V7H7v4H5V9H3V7H1V5h2V3h2z',
 more:'M1 1h6v6H1zm8 0h6v6H9zM1 9h6v6H1zm8 0h6v6H9z',
 plus:'M7 2h2v5h5v2H9v5H7V9H2V7h5z',minus:'M2 7h12v2H2z',
 fit:'M1 1h5v2H3v3H1zm9 0h5v5h-2V3h-3zM1 10h2v3h3v2H1zm12 0h2v5h-5v-2h3zM6 6h4v4H6z',
 eye:'M4 3h8v1h1v1h1v1h1v1h1v2h-1v1h-1v1h-1v1h-1v1H4v-1H3v-1H2v-1H1V9H0V7h1V6h1V5h1V4h1zm1 2v1H4v1H3v2h1v1h1v1h6v-1h1V9h1V7h-1V6h-1V5zm2 1h3v4H6V7h1z',
 info:'M5 1h6v1h2v2h2v8h-2v2h-2v1H5v-1H3v-2H1V4h2V2h2zm2 3v2h2V4zm0 3v5h2V7z',
 cross:'M7 1h2v4H7zm0 10h2v4H7zM1 7h4v2H1zm10 0h4v2h-4zM6 6h4v4H6z',
 save:'M1 1h11v1h1v1h1v1h1v11H1zm3 1v4h7V2zM3 9v5h10V9z',
 pin:'M3 2h10v2h1v5h-2v2h-2v2H9v2H7v-2H6v-2H4V9H2V4h1zm3 3v4h4V5z',
 copy:'M1 1h10v2H3v8H1zm4 4h10v10H5zm2 2v6h6V7z',
 step:'M2 3h2v1h2v1h1v1h2v1h2v2H9v1H7v1H6v1H4v1H2zm10 0h2v10h-2z',
 hand:'M2 1h2v1h1v1h1v1h1v1h1v1h1v1h1v1h1v1h1v1H8v2h1v2H7v-2H6v-2H5v1H4v1H2z'
}
export function icon(name,cls=''){
 return '<svg class="ico '+cls+'" viewBox="0 0 16 16" aria-hidden="true" fill="currentColor" shape-rendering="crispEdges"><path fill-rule="evenodd" d="'+(paths[name]||paths.go)+'"/></svg>'
}
export const logo='<svg viewBox="0 0 36 24" fill="currentColor" class="mark" aria-hidden="true"><path d="M2 2h6v7h4V2h6v20h-6v-8H8v8H2zM21 2h13v5h-8v10h8v5H21z"/></svg>'
export function titleArt(){
 const glyphs=[
  'M7 1h4v6h1v3h1v2h2v2h2v4h-3v-1h-2v-2h-2v-2H9v-2H8v2H7v2H5v2H3v1H0v-4h2v-2h2v-2h2V7h1z',
  'M7 0h3v4h2V2h1V1h3v2h-1v1h-1v1h3v2h-4v1h2v1h2v2h-4v-1h-2V9h-1v2H7V9H6v1H4v1H0V9h2V8h2V7H0V5h3V4H2V3H1V1h3v1h1v2h2zM7 11h3v1h7v2h-6v1h2v1h4v2h-6v-1H9v-1H8v1H6v1H0v-2h4v-1h2v-1H0v-2h7z',
  'M2 0h3v1h1v2H3V2H2zM0 4h7v3H6v2H5v1h1V9h2v2H7v1h1v2H6v-1H5v5H2v-6H0V9h2V8h1V7h1V6H0zM9 0h3v6h2v1h2v2h1v4h-2v-2h-2v-1h-1v8H9z',
  'M7 0h3v1h1v1h6v5h-3V5H3v2H0V2h7zM4 6h9v2H4zM0 9h17v3h-5v3h2v-2h3v4h-1v1h-6v-1H9v-5H7v2H6v2H5v1H3v1H0v-3h2v-1h1v-2H0z',
  'M4 0h3v4H6v2H5v2H3v2H0V6h2V4h1V2h1zM10 0h3v2h1v2h1v2h2v4h-3V8h-2V6h-1V4h-1zM7 6h3v3H9v2H8v2H7v1h5v-2h-1v-2h3v2h1v2h1v2h1v2h-4v-1H1v-3h2v-2h1v-2h1V8h2z',
  'M1 1h16v16h-1v1h-5v-3h3V4H1zM0 5h12v2H0zM1 8h11v7H1zm3 2v3h5v-3z'
 ]
 const row=(dy,shade)=>glyphs.map((p,i)=>'<path transform="translate('+i*19+' '+dy+')" fill-rule="evenodd" fill="'+(shade?(i<4?'#807867':'#9c511c'):'url(#'+(i<4?'ivory':'gold')+')')+'" d="'+p+'"/>').join('')
 return '<svg role="img" aria-label="人类补完公司" class="wordmark" viewBox="0 0 112 20" shape-rendering="crispEdges"><defs><linearGradient id="ivory" x2="0" y2="1"><stop stop-color="#fffcef"/><stop offset=".68" stop-color="#fff4d7"/><stop offset="1" stop-color="#e8d9b6"/></linearGradient><linearGradient id="gold" x2="0" y2="1"><stop stop-color="#ffdc67"/><stop offset=".75" stop-color="#ffb334"/><stop offset="1" stop-color="#f69822"/></linearGradient></defs>'+row(1,true)+row(0,false)+'</svg>'
}
