# Jordan’s Head

[Open the interactive model](https://jrdn-r.github.io/jordans-head/story/)

The guided tour starts automatically and loops through **Sinuses**, **Ear tube** and **Eardrum**. Select a section to jump there.

- Press **Pause** to freeze the camera, arrows and animation. **Play** resumes the tour.
- Swipe horizontally to turn the head or vertically to tilt it. Each swipe follows one axis and pauses playback.
- Pinch or double-tap the area you want to see. While zoomed in, move two fingers together to pan. The **+** and **−** buttons, keyboard and mouse wheel also control zoom. Zooming pauses the tour.
- Tap the crosshair to face forward. The sinuses remain faintly visible. Zoom in to reveal the cavities, then zoom out to restore the portrait. Press **Play** to restart the tour.
- Tap **spin ‘em 😮‍💨** or make two quick swipes along the same axis to trigger a short animated gag. The head spins, closes its eyes and flings green droplets. The controls lock briefly, then the tour returns to the same view, zoom and playback state.

![Jordan’s Head, The Sinus Story](share.png)

The animations illustrate one possible sequence during a respiratory infection. The example shows green mucus in all four sinus groups, with the greatest buildup above the eyes, especially on the right. The first view turns to show the deeper sphenoid sinus. The color and distribution are illustrative. The cutaways combine structures at different depths and enlarge small features for clarity. This model cannot identify an individual blockage or confirm an eardrum injury.

## Share the tour

Send [the story link](https://jrdn-r.github.io/jordans-head/story/) to share the viewer. The page includes the preview title and image before any scripts run. The 3D model loads separately when someone opens the link.

## Run offline

Download [Jordans-Head.html](https://jrdn-r.github.io/jordans-head/Jordans-Head.html) and open it in a browser with JavaScript and WebGL. The file includes the 3D engine, geometry and animations. No build step or network connection is required. With reduced motion enabled, the tour advances between still cutaways. A spin you trigger uses one slower turn and less wobble.

## Anatomy references

* [Cleveland Clinic, paranasal sinuses](https://my.clevelandclinic.org/health/body/paranasal-sinuses)
* [Cleveland Clinic, sinus pressure](https://my.clevelandclinic.org/health/symptoms/24690-sinus-pressure)
* [Kenhub, Eustachian tube anatomy](https://www.kenhub.com/en/library/anatomy/eustachian-tube)
* [Johns Hopkins Medicine, middle ear infection in adults](https://www.hopkinsmedicine.org/health/conditions-and-diseases/otitis-media-middle-ear-infection-in-adults)
* [Mayo Clinic, ruptured eardrum](https://www.mayoclinic.org/diseases-conditions/ruptured-eardrum/symptoms-causes/syc-20351879)

## Credits

The outer head uses the supplied Jordan portrait mesh, reshaped and textured using the six reference views. The internal structures are illustrative meshes. The spin sequence is a visual joke.

[Three.js r161](https://github.com/mrdoob/three.js/tree/r161) is distributed under the MIT license. [Inter](https://rsms.me/inter/) is distributed under the SIL Open Font License 1.1. [meshoptimizer](https://github.com/zeux/meshoptimizer) is distributed under the MIT license. The licenses and model credits are included in `Jordans-Head.html` and `jordan-6.js`.
