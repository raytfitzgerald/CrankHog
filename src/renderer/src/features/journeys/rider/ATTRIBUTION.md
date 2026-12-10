# Rider models

`rider.glb` and `rider-female.glb` are the Superhero Male and Superhero Female base characters from Quaternius' **Universal Base Characters** (Standard), CC0 1.0 (public domain): https://quaternius.com/packs/universalbasecharacters.html

Both were repacked for CrankHog from the pack's `Base Characters/Godot - UE/Superhero_*_FullBody.gltf`: the body mesh and its skeleton only (positions, normals, joints and weights, and the inverse bind matrices), with no hair, eyebrows, eyes, texture coordinates or textures, and nothing moved or scaled. The two share the pack's skeleton, bone for bone. The kit colours are painted on at load time by `rider-rig.ts` (`wardrobe/kit-paint.ts` maps the female body's landmarks onto the male's for the patterns); her ponytail, and the avatar's eyes, brows and mouth, are built in code. CC0 asks for no credit; this note is here so the source is easy to find.
