"use strict";
const pi = Math.PI;
function height(x, z) {
  return 5*z*z*Math.cos(x) - Math.exp(10*x - pi/2);
}
function grid(name, nx, nz, point) {
  const v = [], f = [];
  for (let j = 0; j < nz; ++j) {
    for (let i = 0; i < nx; ++i) {
      v.push(point(i/(nx-1), j/(nz-1)));
      if (i && j) {
        const a = (j-1)*nx + i-1;
        f.push([a, a+nx, a+nx+1], [a, a+nx+1, a+1]);
      }
    }
  }
  return {name, v, f};
}
function surface(n=41, m=129) {
  return grid("horizon", m, n, (u,w) => {
    const x = (2*u-1)*pi, z = (2*w-1)*pi;
    return [x, height(x,z), z];
  });
}
function toOBJ({name, v, f}) {
  const lines = ["o " + name];
  for (const p of v)
    lines.push("v " + p.join(" "));
  for (const face of f) {
    const ids = face.map(i => i + 1);
    lines.push("f " + ids.join(" "));
  }
  return lines.join("\n") + "\n";
}
