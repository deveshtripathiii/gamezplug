// Chai Catcher 3D: move the 3D wooden tray left and right to catch falling chai,
// biscuits, samosas, and golden kettles while dodging spicy chillies.
function game(ctx) {
  var kit = ctx.kit;
  var d3 = kit.d3;
  var W = 240;
  var H = 320;
  var dark = ctx.mode !== "light";
  var MAX_LIVES = 5;

  var C = dark
    ? { sky: "#1b1210", fog: "#2a1a14", floor: "#3a2418", stripe: "#4a2e1e", tray: "#c97b36", fever: "#ffd43b" }
    : { sky: "#ffe8b8", fog: "#ffd89b", floor: "#d9b382", stripe: "#c99e67", tray: "#6b3a1a", fever: "#f59f00" };

  function start(rand) {
    var s = {
      score: 0,
      over: false,
      won: false,
      lives: MAX_LIVES,
      level: 1,
      x: 0,
      drops: [],
      wait: 28,
      caught: 0,
      streak: 0,
      combo: 1,
      shield: 0,
      big: 0,
      magnet: 0,
      slow: 0,
    };
    kit.timer(s, "clock", 60);
    s.time = kit.secondsLeft(s, "clock");
    s.progress = 0;
    s.status = "Catch chai & snacks, dodge chillies!";
    return s;
  }

  function spawn(s, rand) {
    var r = rand();
    var t = "cup";
    var chiliCut = Math.max(0.68, 0.80 - s.level * 0.02);
    if (r > 0.97) t = "kettle";
    else if (r > 0.92) {
      var pups = ["shield", "big", "magnet", "slow"];
      t = pups[kit.int(rand, 0, pups.length - 1)];
    } else if (r > 0.85) t = "samosa";
    else if (r > 0.76) t = "bis";
    else if (r > chiliCut) t = "chili";

    s.drops.push({
      x: -2.8 + rand() * 5.6,
      y: 5.5,
      t: t,
      v: 0.055 + s.level * 0.01 + rand() * 0.02,
    });
  }

  function loseLife(s, sx) {
    var px = W / 2 + sx * 26;
    if (s.shield > 0) {
      s.status = "Shield blocked!";
      kit.sfx(s, "blip", { pitch: 0.8 });
      kit.fx.burst(s, px, H - 55, { colour: "#4dabf7", count: 8, speed: 60 });
      return;
    }
    s.lives--;
    s.combo = 1;
    s.streak = 0;
    s.status = "Ouch! -1 life";
    kit.sfx(s, "hit");
    kit.fx.burst(s, px, H - 55, { colour: "#e03131", count: 12, speed: 90 });
  }

  function step(s, input, rand) {
    var tw = s.big > 0 ? 1.55 : 0.95;
    if (input.left) s.x -= 0.18;
    if (input.right) s.x += 0.18;
    s.x = kit.clamp(s.x, -3.2 + tw / 2, 3.2 - tw / 2);

    if (s.shield > 0) s.shield--;
    if (s.big > 0) s.big--;
    if (s.magnet > 0) s.magnet--;
    if (s.slow > 0) s.slow--;

    var fever = s.streak >= 15;
    if (--s.wait <= 0) {
      s.wait = Math.max(18, kit.int(rand, 24, 42) - s.level * 2);
      spawn(s, rand);
    }

    var speedMult = s.slow > 0 ? 0.5 : 1;
    s.drops = s.drops.filter(function (d) {
      d.y -= d.v * speedMult;
      if (s.magnet > 0 && d.t !== "chili" && d.y < 5.5) {
        d.x += (s.x - d.x) * 0.08;
      }

      if (d.y <= 0.75 && d.y >= 0.1 && Math.abs(d.x - s.x) <= tw + 0.35) {
        var px = W / 2 + d.x * 26;
        if (d.t === "chili") {
          loseLife(s, d.x);
        } else if (d.t === "shield" || d.t === "big" || d.t === "magnet" || d.t === "slow") {
          s[d.t] = 240;
          s.score += 5;
          s.status = "Power-up: " + d.t + "!";
          kit.sfx(s, "power");
          kit.fx.burst(s, px, H - 55, { colour: "#4dabf7", count: 12, speed: 80 });
        } else {
          var base = d.t === "kettle" ? 5 : d.t === "samosa" ? 4 : d.t === "bis" ? 3 : 1;
          var pts = base * s.combo * (fever ? 2 : 1);
          s.score += pts;
          s.caught++;
          s.streak++;
          if (s.streak % 5 === 0 && s.combo < 5) s.combo++;
          if (d.t === "kettle" && s.lives < MAX_LIVES) {
            s.lives++;
            s.status = "Golden Kettle! +1 life";
            kit.sfx(s, "win");
            kit.fx.burst(s, px, H - 55, { colour: "#ffd43b", count: 16, speed: 100 });
          } else {
            kit.sfx(s, "coin", { pitch: Math.min(1.8, 0.9 + s.combo * 0.15) });
            kit.fx.burst(s, px, H - 55, { colour: fever ? "#ffd43b" : "#f3d9b1", count: 8, speed: 70 });
            s.status = fever ? "CHAI FEVER 2x! +" + pts : "x" + s.combo + " streak " + s.streak;
          }
        }
        return false;
      }

      if (d.y < -0.4) {
        if (d.t === "cup" || d.t === "bis" || d.t === "samosa") {
          loseLife(s, d.x);
        }
        return false;
      }
      return true;
    });

    s.level = 1 + Math.floor(s.caught / 10);
    s.progress = (s.caught % 10) / 10;

    if (kit.tick(s, "clock")) {
      s.over = true;
      s.won = true;
      s.status = "Time up! Score: " + s.score;
      kit.sfx(s, "win");
    }
    if (s.lives <= 0) {
      s.over = true;
      s.status = "Chai spilled! Score: " + s.score;
      kit.sfx(s, "lose");
    }
    s.time = kit.secondsLeft(s, "clock");
    return s;
  }

  function draw(s) {
    var cam = d3.camera({ x: 0, y: 3.2, z: -8.5, pitch: -0.18, fov: 60, far: 35, width: W, height: H });
    var scene = [
      d3.plane(0, 0, 0, 14, 14, C.floor),
      d3.plane(0, 0.02, 0, 7.5, 0.35, C.stripe),
    ];

    var tw = s.big > 0 ? 1.55 : 0.95;
    if (s.shield > 0) {
      scene.push(d3.box(s.x, 0.35, 0, tw * 2 + 0.25, 0.35, 1.1, "#4dabf7"));
    }
    scene.push(d3.box(s.x, 0.35, 0, tw * 2, 0.28, 1.0, s.streak >= 15 ? C.fever : C.tray));

    for (var i = 0; i < s.drops.length; i++) {
      var d = s.drops[i];
      if (d.t === "cup") {
        scene.push(d3.box(d.x, d.y, 0, 0.55, 0.65, 0.55, "#c97b36"));
        scene.push(d3.box(d.x, d.y + 0.36, 0, 0.48, 0.12, 0.48, "#f3d9b1"));
      } else if (d.t === "bis") {
        scene.push(d3.box(d.x, d.y, 0, 0.65, 0.22, 0.55, "#e8a838"));
      } else if (d.t === "samosa") {
        scene.push(d3.box(d.x, d.y, 0, 0.6, 0.55, 0.6, "#d48c28"));
      } else if (d.t === "kettle") {
        scene.push(d3.sphere(d.x, d.y, 0, 0.42, "#ffd43b", { detail: 1 }));
      } else if (d.t === "chili") {
        scene.push(d3.box(d.x, d.y, 0, 0.34, 0.68, 0.34, "#e03131"));
        scene.push(d3.box(d.x, d.y + 0.4, 0, 0.16, 0.18, 0.16, "#2b8a3e"));
      } else {
        var col = d.t === "shield" ? "#4dabf7" : d.t === "big" ? "#74c0fc" : d.t === "magnet" ? "#b197fc" : "#63e6be";
        scene.push(d3.sphere(d.x, d.y, 0, 0.38, col, { detail: 1 }));
      }
    }

    var out = [kit.shape.rect(0, 0, W, H, C.sky)];
    out = out.concat(d3.render(cam, scene, { fog: C.fog, fogStart: 12, light: { x: 2, y: 8, z: -4 } }));
    return out.concat(kit.fx.draw(s));
  }

  return {
    width: W,
    height: H,
    controls: ["left", "right"],
    help: "Left and right move the 3D chai tray.",
    start: start,
    step: step,
    draw: draw,
  };
}
