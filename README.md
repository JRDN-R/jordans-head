# Jordan’s Head

[Open the interactive model](https://jrdn-r.github.io/jordans-head/)

The guided tour starts automatically and loops through **Sinuses**, **Ear tube** and **Eardrum**. Select a section to jump there.

- Press **Pause** to freeze the camera, arrows and animation. **Play** resumes the tour.
- Swipe horizontally to turn the head or vertically to tilt it. Each swipe follows one axis and pauses playback.
- Tap the crosshair to return to the centered overview. Press **Play** to start again.

![Side view of the sinuses and middle ear](share.png)

The animations illustrate one possible sequence during a respiratory infection. Green represents mucus in both frontal sinuses, with slightly more on the patient’s right. The color and distribution are illustrative. The cutaways combine structures at different depths and enlarge small features for clarity. This model cannot identify an individual blockage or confirm an eardrum injury.

## Run offline

Download `index.html` and open it in a browser with JavaScript and WebGL. The file includes the 3D engine, geometry and animations. No build step or network connection is required. With reduced motion enabled, the tour advances between still cutaways.

## Anatomy references

* [Cleveland Clinic, paranasal sinuses](https://my.clevelandclinic.org/health/body/paranasal-sinuses)
* [Cleveland Clinic, sinus pressure](https://my.clevelandclinic.org/health/symptoms/24690-sinus-pressure)
* [Kenhub, Eustachian tube anatomy](https://www.kenhub.com/en/library/anatomy/eustachian-tube)
* [Johns Hopkins Medicine, middle ear infection in adults](https://www.hopkinsmedicine.org/health/conditions-and-diseases/otitis-media-middle-ear-infection-in-adults)
* [Mayo Clinic, ruptured eardrum](https://www.mayoclinic.org/diseases-conditions/ruptured-eardrum/symptoms-causes/syc-20351879)

## Credits

The outer head uses the [Infinite head scan by Lee Perry-Smith](https://github.com/mrdoob/three.js/tree/dev/examples/models/gltf/LeePerrySmith), Infinite-Realities, under [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/). It was recentered and adapted with ambient occlusion, a new surface material and cutaway rendering. The internal structures are illustrative meshes.

[Three.js r161](https://github.com/mrdoob/three.js/tree/r161) is distributed under the MIT license. The license and model credits are included in `index.html`.
