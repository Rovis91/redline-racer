// Script inventory: shared engine, explicit borrowed catalogues, then the selected circuit. Keep lists in dependency order.
(function (G) {
  G.GAME_ASSETS = {
    "core": [
      "vendor/three/three.classic.js",
      "src/data/maps.js",
      "src/data/menu-cards.js",
      "src/data/gold-laps.js",
      "src/data/taunts.js",
      "src/engine/sim.js",
      "src/engine/destruction.js",
      "src/engine/damage-walls.js",
      "src/engine/damage-scenery.js",
      "src/engine/damage-body.js",
      "src/engine/damage-car.js",
      "src/engine/session.js",
      "src/audio/samples.js",
      "src/audio/instruments.js",
      "src/audio/audio.js",
      "src/render/textures.js",
      "src/render/shapes.js",
      "src/render/textures-cars.js",
      "src/render/shapes-cars.js",
      "src/render/shapes-small.js",
      "src/render/scenery.js",
      "src/render/crowd.js",
      "src/render/cells.js",
      "src/render/hud.js",
      "src/engine/lang.js",
      "src/render/map-icons.js",
      "src/render/menu-ui.js",
      "src/engine/devices.js",
      "src/engine/network.js"
    ],
    "maps": {
      "paris": [
        "src/maps/paris/textures-paris.js",
        "src/maps/paris/textures-paris-bati.js",
        "src/maps/paris/shapes-paris.js",
        "src/maps/paris/shapes-paris-bati.js",
        "src/maps/paris/shapes-paris-blender.js",
        "src/maps/paris/shapes-paris-sculpt.js",
        "src/maps/paris/scenery-paris.js"
      ],
      "canal": [
        "src/maps/canal/textures-canal.js",
        "src/maps/canal/shapes-canal.js",
        "src/maps/canal/shapes-canal-blender.js",
        "src/maps/canal/shapes-canal-sculpt.js",
        "src/maps/canal/scenery-canal-places.js",
        "src/maps/canal/scenery-canal.js"
      ],
      "stade": [
        "src/maps/stade/textures-stade.js",
        "src/maps/stade/shapes-stade-blender.js",
        "src/maps/stade/shapes-stade-sculpt.js",
        "src/maps/stade/shapes-stade.js",
        "src/maps/stade/scenery-stade.js",
        "src/maps/stade/scenery-stade-hall.js",
        "src/maps/stade/scenery-stade-show.js"
      ],
      "givre": [
        "src/maps/givre/textures-givre.js",
        "src/maps/givre/shapes-givre.js",
        "src/maps/givre/shapes-givre-bati.js",
        "src/maps/givre/shapes-givre-blender.js",
        "src/maps/givre/shapes-givre-sculpt.js",
        "src/maps/givre/scenery-givre-lap.js",
        "src/maps/givre/scenery-givre.js"
      ],
      "terre": [
        "src/maps/terre/textures-terre.js",
        "src/maps/terre/shapes-terre.js",
        "src/maps/terre/shapes-terre-ocres.js",
        "src/maps/terre/shapes-terre-blender.js",
        "src/maps/terre/shapes-terre-sculpt.js",
        "src/maps/terre/scenery-terre.js",
        "src/maps/terre/scenery-terre-nature.js",
        "src/maps/terre/scenery-terre-village.js",
        "src/maps/terre/scenery-terre-rallye.js"
      ],
      "touge": [
        "src/maps/touge/textures-touge.js",
        "src/maps/touge/shapes-touge.js",
        "src/maps/touge/shapes-touge-blender.js",
        "src/maps/touge/shapes-touge-sculpt.js",
        "src/maps/touge/scenery-touge-relief.js",
        "src/maps/touge/scenery-touge-forest.js",
        "src/maps/touge/scenery-touge.js"
      ],
      "wangan": [
        "src/maps/wangan/textures-wangan.js",
        "src/maps/wangan/shapes-wangan.js",
        "src/maps/wangan/shapes-wangan-port.js",
        "src/maps/wangan/shapes-wangan-ville.js",
        "src/maps/wangan/shapes-wangan-blender.js",
        "src/maps/wangan/shapes-wangan-sculpt.js",
        "src/maps/wangan/scenery-wangan.js"
      ],
      "barrage": [
        "src/maps/barrage/textures-barrage.js",
        "src/maps/barrage/shapes-barrage.js",
        "src/maps/barrage/shapes-barrage-blender.js",
        "src/maps/barrage/shapes-barrage-sculpt.js",
        "src/maps/barrage/scenery-barrage-forest.js",
        "src/maps/barrage/scenery-barrage.js"
      ],
      "perse": [
        "src/maps/perse/textures-perse.js",
        "src/maps/perse/shapes-perse.js",
        "src/maps/perse/shapes-perse-blender.js",
        "src/maps/perse/shapes-perse-sculpt.js",
        "src/maps/perse/shapes-perse-bati.js",
        "src/maps/perse/scenery-perse.js"
      ],
      "chapada": [
        "src/maps/chapada/textures-chapada.js",
        "src/maps/chapada/shapes-chapada.js",
        "src/maps/chapada/shapes-chapada-blender.js",
        "src/maps/chapada/shapes-chapada-sculpt.js",
        "src/maps/chapada/shapes-chapada-flora.js",
        "src/maps/chapada/shapes-chapada-city.js",
        "src/maps/chapada/scenery-chapada-forest.js",
        "src/maps/chapada/scenery-chapada-city.js",
        "src/maps/chapada/scenery-chapada-life.js",
        "src/maps/chapada/scenery-chapada.js"
      ],
      "volcan": [
        "src/maps/volcan/textures-volcan.js",
        "src/maps/volcan/textures-volcan-route.js",
        "src/maps/volcan/shapes-volcan-atelier.js",
        "src/maps/volcan/shapes-volcan-blender.js",
        "src/maps/volcan/shapes-volcan-roche.js",
        "src/maps/volcan/shapes-volcan-bati.js",
        "src/maps/volcan/shapes-volcan-port.js",
        "src/maps/volcan/shapes-volcan-rural.js",
        "src/maps/volcan/shapes-volcan-expedition.js",
        "src/maps/volcan/shapes-volcan-flore.js",
        "src/maps/volcan/relief-volcan.js",
        "src/maps/volcan/scenery-volcan.js",
        "src/maps/volcan/scenery-volcan-port.js",
        "src/maps/volcan/scenery-volcan-village.js",
        "src/maps/volcan/scenery-volcan-fermes.js",
        "src/maps/volcan/scenery-volcan-falaises.js",
        "src/maps/volcan/scenery-volcan-approche.js",
        "src/maps/volcan/scenery-volcan-cratere.js",
        "src/maps/volcan/scenery-volcan-galerie.js",
        "src/maps/volcan/scenery-volcan-descente.js",
        "src/maps/volcan/scenery-volcan-cote.js",
        "src/maps/volcan/scenery-volcan-relief.js",
        "src/maps/volcan/scenery-volcan-flore.js",
        "src/maps/volcan/scenery-volcan-vie.js"
      ],
      "plage": [
        "src/maps/plage/textures-plage.js",
        "src/maps/plage/shapes-plage.js",
        "src/maps/plage/shapes-plage-blender.js",
        "src/maps/plage/shapes-plage-sculpt.js",
        "src/maps/plage/shapes-plage-bati.js",
        "src/maps/plage/scenery-plage-fill.js",
        "src/maps/plage/scenery-plage.js"
      ],
      "ville": [
        "src/maps/ville/textures-ville.js",
        "src/maps/ville/shapes-ville.js",
        "src/maps/ville/shapes-ville-blender.js",
        "src/maps/ville/shapes-ville-sculpt.js",
        "src/maps/ville/scenery-ville.js",
        "src/maps/ville/scenery-ville-street.js",
        "src/maps/ville/scenery-ville-landmarks.js"
      ],
      "area51": [
        "src/maps/area51/textures-area51.js",
        "src/maps/area51/textures-area51-route.js",
        "src/maps/area51/shapes-area51-blender.js",
        "src/maps/area51/shapes-area51-build.js",
        "src/maps/area51/shapes-area51-sculpt.js",
        "src/maps/area51/shapes-area51-relief.js",
        "src/maps/area51/shapes-area51-hall.js",
        "src/maps/area51/shapes-area51-dish.js",
        "src/maps/area51/shapes-area51-airfield.js",
        "src/maps/area51/shapes-area51-souterrain.js",
        "src/maps/area51/shapes-area51-perimetre.js",
        "src/maps/area51/shapes-area51-radio.js",
        "src/maps/area51/shapes-area51-desert.js",
        "src/maps/area51/scenery-area51.js",
        "src/maps/area51/scenery-area51-pistes.js",
        "src/maps/area51/scenery-area51-virages.js",
        "src/maps/area51/scenery-area51-hangar.js",
        "src/maps/area51/scenery-area51-bunker.js",
        "src/maps/area51/scenery-area51-antennes.js",
        "src/maps/area51/scenery-area51-collines.js",
        "src/maps/area51/scenery-area51-sites.js",
        "src/maps/area51/scenery-area51-desert.js",
        "src/maps/area51/scenery-area51-vie.js"
      ],
      "piliers": [
        "src/maps/piliers/textures-piliers.js",
        "src/maps/piliers/textures-piliers-route.js",
        "src/maps/piliers/textures-piliers-tourisme.js",
        "src/maps/piliers/shapes-piliers-roche.js",
        "src/maps/piliers/shapes-piliers-arbres.js",
        "src/maps/piliers/shapes-piliers-blender.js",
        "src/maps/piliers/shapes-piliers-sculpt.js",
        "src/maps/piliers/shapes-piliers-pont.js",
        "src/maps/piliers/shapes-piliers-ouvrages.js",
        "src/maps/piliers/shapes-piliers-tourisme.js",
        "src/maps/piliers/scenery-piliers.js",
        "src/maps/piliers/scenery-piliers-foret.js",
        "src/maps/piliers/scenery-piliers-corniches.js",
        "src/maps/piliers/scenery-piliers-pont.js",
        "src/maps/piliers/scenery-piliers-plateaux.js",
        "src/maps/piliers/scenery-piliers-descente.js",
        "src/maps/piliers/scenery-piliers-tourisme.js",
        "src/maps/piliers/scenery-piliers-vie.js"
      ],
      "lune": [
        "src/maps/lune/textures-lune.js",
        "src/maps/lune/textures-lune-route.js",
        "src/maps/lune/shapes-lune-blender.js",
        "src/maps/lune/shapes-lune-atelier.js",
        "src/maps/lune/shapes-lune-relief.js",
        "src/maps/lune/shapes-lune-base.js",
        "src/maps/lune/shapes-lune-site.js",
        "src/maps/lune/shapes-lune-guidage.js",
        "src/maps/lune/scenery-lune.js",
        "src/maps/lune/scenery-lune-base.js",
        "src/maps/lune/scenery-lune-occidental.js",
        "src/maps/lune/scenery-lune-cretes.js",
        "src/maps/lune/scenery-lune-arene.js",
        "src/maps/lune/scenery-lune-bassin.js",
        "src/maps/lune/scenery-lune-guidage.js",
        "src/maps/lune/scenery-lune-vie.js"
      ],
      "autoroute": [
        "src/maps/autoroute/textures-autoroute.js",
        "src/maps/autoroute/textures-autoroute-route.js",
        "src/maps/autoroute/shapes-autoroute-blender.js",
        "src/maps/autoroute/shapes-autoroute-sculpt.js",
        "src/maps/autoroute/shapes-autoroute-batiments.js",
        "src/maps/autoroute/shapes-autoroute-vehicules.js",
        "src/maps/autoroute/shapes-autoroute-rue.js",
        "src/maps/autoroute/scenery-autoroute.js",
        "src/maps/autoroute/scenery-autoroute-ville.js",
        "src/maps/autoroute/scenery-autoroute-boulevard.js",
        "src/maps/autoroute/scenery-autoroute-quartier.js",
        "src/maps/autoroute/scenery-autoroute-pont.js",
        "src/maps/autoroute/scenery-autoroute-trou.js",
        "src/maps/autoroute/scenery-autoroute-metro.js",
        "src/maps/autoroute/scenery-autoroute-vie.js"
      ],
      "egee": [
        "src/maps/egee/textures-egee.js",
        "src/maps/egee/textures-egee-route.js",
        "src/maps/egee/shapes-egee-relief.js",
        "src/maps/egee/shapes-egee-bati.js",
        "src/maps/egee/shapes-egee-port.js",
        "src/maps/egee/shapes-egee-vie.js",
        "src/maps/egee/shapes-egee-blender.js",
        "src/maps/egee/shapes-egee-sculpt.js",
        "src/maps/egee/scenery-egee.js",
        "src/maps/egee/scenery-egee-port.js",
        "src/maps/egee/scenery-egee-ascension.js",
        "src/maps/egee/scenery-egee-village.js",
        "src/maps/egee/scenery-egee-balcon.js",
        "src/maps/egee/scenery-egee-descente.js",
        "src/maps/egee/scenery-egee-life.js"
      ],
      "steam": [
        "src/maps/steam/textures-steam.js",
        "src/maps/steam/skin-steam.js",
        "src/maps/steam/shapes-steam-loco-blender.js",
        "src/maps/steam/shapes-steam-loco.js",
        "src/maps/steam/shapes-steam-station-blender.js",
        "src/maps/steam/shapes-steam-station.js",
        "src/maps/steam/shapes-steam-structures-blender.js",
        "src/maps/steam/shapes-steam-structures.js",
        "src/maps/steam/shapes-steam-nature-blender.js",
        "src/maps/steam/shapes-steam-nature.js",
        "src/maps/steam/shapes-steam-bazaar-blender.js",
        "src/maps/steam/shapes-steam-bazaar.js",
        "src/maps/steam/shapes-steam-works-blender.js",
        "src/maps/steam/shapes-steam-works.js",
        "src/maps/steam/shapes-steam-himal-blender.js",
        "src/maps/steam/shapes-steam-himal.js",
        "src/maps/steam/shapes-steam-fete-blender.js",
        "src/maps/steam/shapes-steam-fete.js",
        "src/maps/steam/shapes-steam-gorge-blender.js",
        "src/maps/steam/shapes-steam-gorge.js",
        "src/maps/steam/loco-steam.js",
        "src/maps/steam/scenery-steam.js",
        "src/maps/steam/scenery-steam-life.js",
        "src/maps/steam/scenery-steam-soul.js",
        "src/maps/steam/scenery-steam-events.js"
      ],
      "roomba": [
        "src/maps/roomba/textures-roomba.js",
        "src/maps/roomba/shapes-roomba-base.js",
        "src/maps/roomba/shapes-roomba-blender.js",
        "src/maps/roomba/shapes-roomba-sculpt.js",
        "src/maps/roomba/skin-roomba.js",
        "src/maps/roomba/plan-roomba.js",
        "src/maps/roomba/cat-roomba.js",
        "src/maps/roomba/scenery-roomba-life.js",
        "src/maps/roomba/scenery-roomba.js"
      ],
      "london": [
        "src/maps/london/textures-london.js",
        "src/maps/london/skin-london.js",
        "src/maps/london/shapes-london-base.js",
        "src/maps/london/shapes-london-houses-blender.js",
        "src/maps/london/shapes-london-houses.js",
        "src/maps/london/shapes-london-street-blender.js",
        "src/maps/london/shapes-london-street.js",
        "src/maps/london/shapes-london-fleet-blender.js",
        "src/maps/london/shapes-london-fleet.js",
        "src/maps/london/shapes-london-landmarks-blender.js",
        "src/maps/london/shapes-london-landmarks.js",
        "src/maps/london/roller-london.js",
        "src/maps/london/scenery-london.js",
        "src/maps/london/scenery-london-life.js",
        "src/maps/london/scenery-london-events.js"
      ],
      "berlin": [
        "src/maps/berlin/shapes-berlin-blender.js",
        "src/maps/berlin/shapes-berlin-sculpt.js",
        "src/maps/berlin/textures-berlin.js",
        "src/maps/berlin/textures-berlin-road.js",
        "src/maps/berlin/tank-berlin.js",
        "src/maps/berlin/shapes-berlin-war.js",
        "src/maps/berlin/scenery-berlin-front.js",
        "src/maps/berlin/scenery-berlin-war.js",
        "src/maps/berlin/scenery-berlin.js"
      ],
      "whiteout": [
        "src/maps/whiteout/textures-whiteout.js",
        "src/maps/whiteout/shapes-whiteout-vehicle-blender.js",
        "src/maps/whiteout/shapes-whiteout-vehicle.js",
        "src/maps/whiteout/plan-whiteout.js",
        "src/maps/whiteout/scenery-whiteout.js"
      ],
      "speedland": [
        "src/maps/speedland/plan-speedland.js",
        "src/maps/speedland/shapes-speedland-vehicle-blender.js",
        "src/maps/speedland/shapes-speedland-vehicle.js",
        "src/maps/speedland/shapes-speedland-living-blender.js",
        "src/maps/speedland/textures-speedland-living.js",
        "src/maps/speedland/shapes-speedland-living.js",
        "src/maps/speedland/textures-speedland-places.js",
        "src/maps/speedland/shapes-speedland-places-blender.js",
        "src/maps/speedland/shapes-speedland-places.js",
        "src/maps/speedland/scenery-speedland-boulevard.js",
        "src/maps/speedland/scenery-speedland-bowl.js",
        "src/maps/speedland/scenery-speedland-tower.js",
        "src/maps/speedland/scenery-speedland-dare.js",
        "src/maps/speedland/scenery-speedland-skyway.js",
        "src/maps/speedland/scenery-speedland-victory.js",
        "src/maps/speedland/scenery-speedland-life.js",
        "src/maps/speedland/scenery-speedland-events.js",
        "src/maps/speedland/scenery-speedland.js"
      ],
      "orbital": [
        "src/maps/orbital/textures-orbital.js",
        "src/maps/orbital/plan-orbital.js",
        "src/maps/orbital/shapes-orbital-vehicle-blender.js",
        "src/maps/orbital/shapes-orbital-vehicle.js",
        "src/maps/orbital/scenery-orbital.js"
      ],
      "extravaganza": [
        "src/maps/extravaganza/textures-extravaganza-living.js",
        "src/maps/extravaganza/textures-extravaganza-places.js",
        "src/maps/extravaganza/textures-extravaganza.js",
        "src/maps/extravaganza/shapes-extravaganza-living-blender.js",
        "src/maps/extravaganza/shapes-extravaganza-living.js",
        "src/maps/extravaganza/shapes-extravaganza-places-blender.js",
        "src/maps/extravaganza/shapes-extravaganza-places.js",
        "src/maps/extravaganza/yacht-extravaganza.js",
        "src/maps/extravaganza/plan-extravaganza.js",
        "src/maps/extravaganza/scenery-extravaganza-estate.js",
        "src/maps/extravaganza/scenery-extravaganza-coast.js",
        "src/maps/extravaganza/scenery-extravaganza-port.js",
        "src/maps/extravaganza/scenery-extravaganza-city.js",
        "src/maps/extravaganza/scenery-extravaganza-avenue.js",
        "src/maps/extravaganza/scenery-extravaganza-expo.js",
        "src/maps/extravaganza/scenery-extravaganza-life.js",
        "src/maps/extravaganza/scenery-extravaganza-events.js",
        "src/maps/extravaganza/scenery-extravaganza.js"
      ],
      "extinction": [
        "src/maps/extinction/textures-extinction-living.js",
        "src/maps/extinction/textures-extinction-places.js",
        "src/maps/extinction/textures-extinction.js",
        "src/maps/extinction/shapes-extinction-living-blender.js",
        "src/maps/extinction/shapes-extinction-living.js",
        "src/maps/extinction/shapes-extinction-places-blender.js",
        "src/maps/extinction/shapes-extinction-places.js",
        "src/maps/extinction/plan-extinction.js",
        "src/maps/extinction/shapes-extinction-vehicle-blender.js",
        "src/maps/extinction/shapes-extinction-vehicle.js",
        "src/maps/extinction/scenery-extinction-ridge.js",
        "src/maps/extinction/scenery-extinction-forest.js",
        "src/maps/extinction/scenery-extinction-delta.js",
        "src/maps/extinction/scenery-extinction-cliffs.js",
        "src/maps/extinction/scenery-extinction-torn.js",
        "src/maps/extinction/scenery-extinction-fire.js",
        "src/maps/extinction/scenery-extinction-ash.js",
        "src/maps/extinction/scenery-extinction-far.js",
        "src/maps/extinction/scenery-extinction-life.js",
        "src/maps/extinction/scenery-extinction-events.js",
        "src/maps/extinction/scenery-extinction.js"
      ],
      "dante": [
        "src/maps/dante/textures-dante.js",
        "src/maps/dante/skin-dante.js",
        "src/maps/dante/shapes-dante-blender.js",
        "src/maps/dante/shapes-dante-sculpt.js",
        "src/maps/dante/cart-dante.js",
        "src/maps/dante/scenery-dante.js",
        "src/maps/dante/scenery-dante-light.js",
        "src/maps/dante/scenery-dante-works.js",
        "src/maps/dante/scenery-dante-events.js",
        "src/maps/dante/scenery-dante-life.js"
      ],
      "mekong": [
        "src/maps/mekong/textures-mekong.js",
        "src/maps/mekong/shapes-mekong-boats.js",
        "src/maps/mekong/shapes-mekong-buildings.js",
        "src/maps/mekong/shapes-mekong-nature.js",
        "src/maps/mekong/shapes-mekong-crocodile.js",
        "src/maps/mekong/scenery-mekong.js"
      ],
      "rome": [
        "src/maps/rome/shapes-rome-blender.js",
        "src/maps/rome/shapes-rome-sculpt.js",
        "src/maps/rome/shapes-romecity-blender.js",
        "src/maps/rome/shapes-romecity-sculpt.js",
        "src/maps/rome/textures-rome.js",
        "src/maps/rome/chariot-rome.js",
        "src/maps/rome/scenery-rome.js",
        "src/maps/rome/scenery-rome-districts.js",
        "src/maps/rome/scenery-rome-life.js"
      ]
    },
    "dependencies": {
      "dante": [
        "src/maps/steam/textures-steam.js"
      ],
      "mekong": [
        "src/maps/chapada/shapes-chapada-flora.js"
      ],
      "wangan": [
        "src/maps/paris/textures-paris.js",
        "src/maps/paris/shapes-paris.js"
      ],
      "stade": [
        "src/maps/canal/textures-canal.js"
      ],
      "terre": [
        "src/maps/canal/textures-canal.js"
      ],
      "perse": [
        "src/maps/paris/shapes-paris.js",
        "src/maps/touge/textures-touge.js",
        "src/maps/chapada/textures-chapada.js"
      ],
      "barrage": [],
      "chapada": [
        "src/maps/touge/textures-touge.js",
        "src/maps/plage/shapes-plage.js"
      ],
      "piliers": [
        "src/maps/chapada/shapes-chapada-flora.js"
      ],
      "plage": [
        "src/maps/touge/textures-touge.js"
      ],
      "egee": [
        "src/maps/perse/shapes-perse.js",
        "src/maps/plage/textures-plage.js",
        "src/maps/plage/shapes-plage.js"
      ],
      "speedland": [
        "src/maps/extravaganza/textures-extravaganza-living.js"
      ],
      "london": [
        "src/maps/paris/shapes-paris.js"
      ],
      "autoroute": [
        "src/maps/paris/shapes-paris.js",
        "src/maps/chapada/textures-chapada.js"
      ]
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
