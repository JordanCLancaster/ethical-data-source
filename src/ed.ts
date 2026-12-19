// Ed the owl, draft 2 (layered SVG so wings, eyes and clipboard can animate). Not final.
export const ED_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 260 280" class="ed" role="img" aria-label="Ed the owl">
<defs>
<pattern id="bodyfx" width="8" height="7" patternUnits="userSpaceOnUse"><path d="M1 6 Q4 1 7 6" stroke="#0E2E4F" stroke-width=".8" fill="none" opacity=".55"/></pattern>
<pattern id="chestfx" width="9" height="8" patternUnits="userSpaceOnUse"><path d="M1.5 6.5 L4.5 2 L7.5 6.5" stroke="#5F82A6" stroke-width="1" fill="none" stroke-linecap="round"/></pattern>
<linearGradient id="bodyshade" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#173F66"/><stop offset=".5" stop-color="#2A5B8C"/><stop offset="1" stop-color="#173F66"/></linearGradient>
</defs>
<ellipse cx="130" cy="262" rx="58" ry="8" fill="#0F2A3D" opacity=".12" class="shadow"/>
<g class="wing wing-l">
<path d="M78 120 C40 126 22 160 20 204 C30 196 38 198 44 204 C44 194 52 192 58 198 C60 186 68 184 74 190 C76 170 82 156 86 146 Z" fill="#163C62" stroke="#0A2238" stroke-width="2.2" stroke-linejoin="round"/>
<g fill="none" stroke-linecap="round"><path d="M30 196 C38 172 54 152 80 138" stroke="#E0B04F" stroke-width="1.8"/><path d="M44 200 C50 180 62 164 82 152" stroke="#E0B04F" stroke-width="1.6"/><path d="M58 196 C62 182 70 172 84 164" stroke="#E0B04F" stroke-width="1.4"/>
<path d="M40 160 q6 -4 12 -2 M52 148 q6 -4 12 -2 M36 176 q6 -4 12 -2" stroke="#4F7BA8" stroke-width="1.2"/></g>
</g>
<g class="wing wing-r">
<path d="M182 120 C220 126 238 160 240 204 C230 196 222 198 216 204 C216 194 208 192 202 198 C200 186 192 184 186 190 C184 170 178 156 174 146 Z" fill="#163C62" stroke="#0A2238" stroke-width="2.2" stroke-linejoin="round"/>
<g fill="none" stroke-linecap="round"><path d="M230 196 C222 172 206 152 180 138" stroke="#E0B04F" stroke-width="1.8"/><path d="M216 200 C210 180 198 164 178 152" stroke="#E0B04F" stroke-width="1.6"/><path d="M202 196 C198 182 190 172 176 164" stroke="#E0B04F" stroke-width="1.4"/>
<path d="M220 160 q-6 -4 -12 -2 M208 148 q-6 -4 -12 -2 M224 176 q-6 -4 -12 -2" stroke="#4F7BA8" stroke-width="1.2"/></g>
</g>
<g class="body">
<path d="M130 44 C80 44 66 84 66 124 C66 182 90 226 130 230 C170 226 194 182 194 124 C194 84 180 44 130 44 Z" fill="url(#bodyshade)" stroke="#0A2238" stroke-width="2.6"/>
<path d="M130 44 C80 44 66 84 66 124 C66 182 90 226 130 230 C170 226 194 182 194 124 C194 84 180 44 130 44 Z" fill="url(#bodyfx)"/>
<path d="M92 40 C88 50 90 60 98 66 C92 62 84 60 76 62 C80 54 84 46 92 40 Z M168 40 C172 50 170 60 162 66 C168 62 176 60 184 62 C180 54 176 46 168 40 Z" fill="#163C62" stroke="#0A2238" stroke-width="2" stroke-linejoin="round"/>
<path d="M86 52 l6 8 M90 46 l4 10 M174 52 l-6 8 M170 46 l-4 10" stroke="#4F7BA8" stroke-width="1.2" stroke-linecap="round"/>
<path d="M130 140 C102 140 92 168 96 196 C100 220 160 220 164 196 C168 168 158 140 130 140 Z" fill="#F4EBD8" stroke="#0A2238" stroke-width="1.6"/>
<path d="M130 140 C102 140 92 168 96 196 C100 220 160 220 164 196 C168 168 158 140 130 140 Z" fill="url(#chestfx)" opacity=".9"/>
<path d="M130 70 C112 58 82 64 80 96 C78 124 104 138 130 128 C156 138 182 124 180 96 C178 64 148 58 130 70 Z" fill="#FBF6EA" stroke="#0A2238" stroke-width="2.2"/>
<g stroke="#D8CCB4" stroke-width="1" fill="none"><path d="M92 112 q10 8 22 8"/><path d="M168 112 q-10 8 -22 8"/><path d="M90 84 q4 -10 14 -14"/><path d="M170 84 q-4 -10 -14 -14"/></g>
<g class="eyes"><circle cx="108" cy="98" r="15" fill="#F0A537"/><circle cx="152" cy="98" r="15" fill="#F0A537"/>
<circle cx="108" cy="98" r="15" fill="none" stroke="#C67D16" stroke-width="1.5"/><circle cx="152" cy="98" r="15" fill="none" stroke="#C67D16" stroke-width="1.5"/>
<circle class="pupil" cx="109" cy="99" r="8.5" fill="#0B1B2B"/><circle class="pupil" cx="151" cy="99" r="8.5" fill="#0B1B2B"/>
<circle cx="112" cy="95" r="3" fill="#fff"/><circle cx="154" cy="95" r="3" fill="#fff"/><circle cx="106" cy="103" r="1.3" fill="#fff"/><circle cx="148" cy="103" r="1.3" fill="#fff"/>
<rect class="blink" x="90" y="82" width="80" height="0" fill="#FBF6EA"/></g>
<g fill="none" stroke="#1B1B1B" stroke-width="2.8"><circle cx="108" cy="98" r="19.5"/><circle cx="152" cy="98" r="19.5"/><path d="M127.5 96 Q130 92 132.5 96"/><path d="M88.5 94 L76 88"/><path d="M171.5 94 L184 88"/></g>
<g fill="#fff" opacity=".55"><path d="M96 86 q6 -6 12 -6 q-8 3 -10 8 Z"/><path d="M140 86 q6 -6 12 -6 q-8 3 -10 8 Z"/></g>
<path d="M124 110 L136 110 L130 124 Z" fill="#3F6E9C" stroke="#0A2238" stroke-width="1.6" stroke-linejoin="round"/>
<g stroke="#E0B04F" stroke-width="1.3" fill="none" opacity=".9"><path d="M76 140 q4 -6 10 -2"/><path d="M174 140 q6 -6 10 -2"/><path d="M74 162 q4 -6 10 -2"/><path d="M176 162 q6 -6 10 -2"/><path d="M80 184 q4 -6 10 -2"/><path d="M170 184 q6 -6 10 -2"/></g>
</g>
<g class="pencil" transform="rotate(32 92 178)"><rect x="86" y="140" width="10" height="56" rx="1.5" fill="#F2B233" stroke="#8A5A1C" stroke-width="1.5"/><rect x="86" y="140" width="10" height="7" fill="#E88A8A" stroke="#8A5A1C" stroke-width="1.5"/><rect x="86" y="146" width="10" height="4" fill="#B8BEC6"/><path d="M86 196 L91 208 L96 196 Z" fill="#F3D9AE" stroke="#8A5A1C" stroke-width="1.5"/><path d="M89.5 204 L91 208 L92.5 204 Z" fill="#333"/></g>
<path d="M84 168 C76 176 76 192 86 198 C92 194 98 186 98 176 C98 168 90 164 84 168 Z" fill="#163C62" stroke="#0A2238" stroke-width="2"/>
<g class="clipboard" transform="rotate(-9 168 182)">
<rect x="146" y="146" width="62" height="78" rx="6" fill="#B07A3E" stroke="#5E3A1A" stroke-width="2.2"/>
<path d="M150 150 h54 M150 220 h54" stroke="#C99456" stroke-width="1.5"/>
<rect x="152" y="155" width="50" height="63" rx="2" fill="#FFFDF5" stroke="#D8CCB4"/>
<rect x="165" y="139" width="24" height="12" rx="3.5" fill="#9AA8B6" stroke="#4A5563" stroke-width="1.6"/><circle cx="177" cy="142" r="2.4" fill="#4A5563"/>
<g stroke="#A9BCD0" stroke-width="1.6" stroke-linecap="round"><path d="M158 166 H183"/><path d="M158 179 H180"/><path d="M158 192 H184"/><path d="M158 205 H178"/></g>
<g stroke="#1E4E7E" stroke-width="2.2" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M186 164 l3 3 l6 -6"/><path d="M186 177 l3 3 l6 -6"/><path d="M186 190 l3 3 l6 -6"/></g>
<rect x="186" y="200" width="10" height="9" rx="1.5" fill="none" stroke="#1E4E7E" stroke-width="1.6"/>
</g>
<path d="M200 168 C212 164 220 176 214 188 C208 196 198 192 196 184 C194 176 194 170 200 168 Z" fill="#163C62" stroke="#0A2238" stroke-width="2"/><path d="M202 174 q6 2 8 8" stroke="#E0B04F" stroke-width="1.2" fill="none"/>
<g class="feet" fill="#E9A43A" stroke="#7A4C14" stroke-width="1.6" stroke-linejoin="round"><path d="M112 226 c-6 8 -12 14 -16 16 c6 0 10 -2 14 -6 c0 6 0 10 -2 14 c4 -2 6 -8 6 -14 c2 6 6 10 10 12 c-2 -6 -4 -12 -6 -20 Z"/><path d="M148 226 c6 8 12 14 16 16 c-6 0 -10 -2 -14 -6 c0 6 0 10 2 14 c-4 -2 -6 -8 -6 -14 c-2 6 -6 10 -10 12 c2 -6 4 -12 6 -20 Z"/></g>
</svg>
`;
