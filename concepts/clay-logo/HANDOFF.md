# Tenzo logo generator: handoff

**Goal.** A local page where Steven picks tiles, types a wish if he likes, and gets new Tenzo logos: the word TENZO, symbol and word, or the symbol.

**Steven's rules for the look.** Very clean: smooth, one or two colours, plain background, no texture, no props. No animation at all; a 3D logo turns only when dragged (or with the arrow keys). References are real pictures from the internet, never AI-made. Only results of Generate are AI-made. The mark is solid on the left and an open frame on the right.

**Direction (Steven, 14.12.2026).** Lime on the darkest green, one colour, smooth and rounded. First round in it: logo-41 to logo-46. The chat uses this direction unless he asks for something else.

**Run.** Browser pane entry `clay-logo`, or `node concepts/clay-logo/server.mjs`, then http://localhost:4790 (127.0.0.1 only). It starts ComfyUI in WSL if needed.

**Files**
- `shapes.mjs`: exact mark and letters as distance fields. Used by the server (depth picture) and by the page (3D model).
- `depth.mjs`: depth picture, and the check of a finished picture against the shape (a poor one is painted again, up to 3 times).
- `colour.mjs`: moves a finished one-colour picture (matte, satin, gloss, balloon) onto the exact recipe colours. Uses sharp from the Tenzo node_modules.
- `refs.mjs`: 20 references with style descriptions, ideas, colours, materials, prompt, local mix.
- `chat.mjs`, `chat.sh`, `chat-prompt.txt`, `chat-schema.json`: the chat. Runs `claude -p --model sonnet` in WSL with the existing login, no tools, no MCP, in an empty folder. Recent chat is sent along each time. If it fails, the page says why and the local mix is used.
- `comfy.mjs`: Z-Image-Turbo with depth control. `server.mjs`: state, queue, web. `index.html`: the page.
- `data/state.json`: logos, picks, chat. `data/refs/`: reference pictures and `sources.json` (page and author). Private inspiration, do not publish.
- `data/archive/` and `archive/`: first version, its logos, AI-made references, TRELLIS scripts, old states. Nothing was deleted.

**Known faults**
- In pictures with two colours the second colour can spread to a neighbour (for example Z next to O, or the frame). The 3D model always has the right colours.
- Exact colours work only for new one-colour logos, not for two colours, glass or metal. Pictures up to logo-40 are as painted.
- The solid half of the mark now has round corners in the round and block letterings. Older pictures still show the sharp points, their 3D models do not.
- Run only one server at a time: two share `data/state.json` and overwrite each other.
- The chat AI reads style descriptions and recipes, it does not see the pictures.
- The check finds a mirrored or wrong mark and missing outlines, it does not judge taste or colour.
- The page loads three.js and the font from the internet.
- There is no button to hide or delete a logo. In `state.json`, `"hidden": true` hides one.
