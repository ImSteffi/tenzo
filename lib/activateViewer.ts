"use client";
/** Request activation now, or when the shared viewer finishes loading. */
export function activateViewerIn(section:HTMLElement){
 section.dataset.viewerActivation="pending";
 document.dispatchEvent(new CustomEvent("tenzo:activate-viewer",{detail:section}));
}
export function scrollToViewerSection(id:string){
 const section=document.getElementById(id);
 if(!section)return;
 section.scrollIntoView({behavior:"smooth",block:"start"});
 if(id.endsWith("-demo")||id==="tour"||(id==="voimalused"||id==="explore")||id==="walk")activateViewerIn(section);
}
