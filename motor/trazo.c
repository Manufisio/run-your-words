// Encaja una palabra en las calles. Secuencia:
//  1 red()      calles en tramos cortos, para poder girar o dar la vuelta en cualquier punto
//  2 campos()   a qué distancia está la calle más cercana en cada dirección
//  3 barre()    cada letra por separado, con libertad de ancho, alto e inclinación; luego, letras vecinas que forman palabra
//  4 ajusta()   camino real más corto por cada trazo de la letra, y nota de parecido con la letra ideal
//  5 une()      enlaces a pie entre letras, por debajo y sin ensuciarlas
//  6 anda()     orden de paso: recorre todo sin levantar el trazo, letra a letra, repitiendo lo mínimo
// Se compila a WebAssembly (herramientas/compila.sh). Coordenadas en metros respecto al punto de búsqueda.
typedef unsigned char u8; typedef unsigned short u16; typedef unsigned int u32;
#define EXP(n) __attribute__((export_name(n)))
__attribute__((import_module("e"), import_name("aviso"))) int aviso(float p, int hechos); // devuelve 1 si hay que parar
__attribute__((import_module("e"), import_name("mira"))) void mira(int a, float b, float c, float d);
extern u8 __heap_base; static u32 tope;
static inline float raiz(float x) { return __builtin_sqrtf(x); }
static inline float fab(float x) { return __builtin_fabsf(x); }
static inline float mn(float a, float b) { return a < b ? a : b; }
static inline float mx(float a, float b) { return a > b ? a : b; }
static inline int fl(float x) { return (int)__builtin_floorf(x); }
#define PI 3.14159265f
static float sen(float x) { x = x - 2 * PI * __builtin_floorf(x / (2 * PI) + .5f); float s = 1; if (x < 0) { x = -x; s = -1; } if (x > PI / 2) x = PI - x; float q = x * x; return s * x * (1 - q / 6 * (1 - q / 20 * (1 - q / 42 * (1 - q / 72)))); }
static float cose(float x) { return sen(x + PI / 2); }
static float atg(float z) { if (z > 1) return PI / 2 - atg(1 / z); float q = z * z; return z * (0.99997726f + q * (-0.33262347f + q * (0.19354346f + q * (-0.11643287f + q * (0.05265332f - 0.01172120f * q))))); }
static float ang(float y, float x) { if (x == 0 && y == 0) return 0; float a = fab(y) > fab(x) * 1e6f ? PI / 2 : atg(fab(y) / mx(fab(x), 1e-9f)); if (x < 0) a = PI - a; return y < 0 ? -a : a; }
EXP("borra") void borra(void) { tope = 0; }
EXP("pide") void *pide(u32 n) { if (!tope) tope = ((u32)&__heap_base + 15) & ~15u; u32 p = tope; tope += (n + 15) & ~15u; u32 hay = __builtin_wasm_memory_size(0) * 65536u; if (tope > hay) { if (__builtin_wasm_memory_grow(0, (tope - hay + 65535u) / 65536u + 16) == (u32)-1) __builtin_trap(); } return (void *)p; }
#define NUEVO(T, n) ((T *)pide((u32)(n) * sizeof(T)))
static void cero(void *p, u32 n) { __builtin_memset(p, 0, n); }
void *memset(void *d, int c, unsigned long n) { u8 *p = d; while (n--) *p++ = (u8)c; return d; }
void *memcpy(void *d, const void *s, unsigned long n) { u8 *p = d; const u8 *q = s; while (n--) *p++ = *q++; return d; }

// ---------- 1. Red en tramos cortos ----------
static int N, M; static float *X, *Y, *LA; static int *EA, *EB, *EO; static u8 *EC; static float *EX, *EY; // EX, EY: dirección
static int *AI, *AD; static float LADO;
static int GN; static int *GI, *GD; static float GC = 60; // rejilla de nudos
EXP("red") int red(int nn, const float *nx, const float *ny, int ne, const int *est, const float *pts, const int *ea, const int *eb, const u8 *cl, float lado, float paso) {
  LADO = lado; int cap = nn, ce = 0;
  for (int e = 0; e < ne; e++) for (int i = est[e] + 1; i < est[e + 1]; i++) { float l = raiz((pts[2 * i] - pts[2 * i - 2]) * (pts[2 * i] - pts[2 * i - 2]) + (pts[2 * i + 1] - pts[2 * i - 1]) * (pts[2 * i + 1] - pts[2 * i - 1])); int k = fl(l / paso) + 1; cap += k; ce += k; }
  X = NUEVO(float, cap); Y = NUEVO(float, cap); EA = NUEVO(int, ce); EB = NUEVO(int, ce); EO = NUEVO(int, ce); EC = NUEVO(u8, ce); LA = NUEVO(float, ce); EX = NUEVO(float, ce); EY = NUEVO(float, ce);
  for (int i = 0; i < nn; i++) { X[i] = nx[i]; Y[i] = ny[i]; } N = nn; M = 0;
  for (int e = 0; e < ne; e++) { int u = ea[e];
    for (int i = est[e] + 1; i < est[e + 1]; i++) { float ax = pts[2 * i - 2], ay = pts[2 * i - 1], dx = pts[2 * i] - ax, dy = pts[2 * i + 1] - ay, l = raiz(dx * dx + dy * dy); if (l < .01f) { if (i == est[e + 1] - 1 && u != eb[e]) { EA[M] = u; EB[M] = eb[e]; EO[M] = e; EC[M] = cl[e]; LA[M] = .01f; EX[M] = 1; EY[M] = 0; M++; } continue; } int k = fl(l / paso) + 1;
      for (int j = 1; j <= k; j++) { int v; if (j == k && i == est[e + 1] - 1) v = eb[e]; else { v = N++; X[v] = ax + dx * j / k; Y[v] = ay + dy * j / k; } EA[M] = u; EB[M] = v; EO[M] = e; EC[M] = cl[e]; LA[M] = l / k; EX[M] = dx / l; EY[M] = dy / l; M++; u = v; } } }
  AI = NUEVO(int, N + 2); AD = NUEVO(int, 2 * M); cero(AI, 4 * (N + 2));
  for (int e = 0; e < M; e++) { AI[EA[e] + 2]++; AI[EB[e] + 2]++; } for (int i = 2; i < N + 2; i++) AI[i] += AI[i - 1];
  for (int e = 0; e < M; e++) { AD[AI[EA[e] + 1]++] = e; AD[AI[EB[e] + 1]++] = e; }
  GN = fl(2 * LADO / GC) + 1; GI = NUEVO(int, GN * GN + 2); GD = NUEVO(int, N); cero(GI, 4 * (GN * GN + 2));
#define CELDA(i) ({ int a_ = fl((X[i] + LADO) / GC), b_ = fl((Y[i] + LADO) / GC); a_ < 0 || b_ < 0 || a_ >= GN || b_ >= GN || AI[(i) + 1] == AI[i] ? -1 : b_ * GN + a_; })
  for (int i = 0; i < N; i++) { int c = CELDA(i); if (c >= 0) GI[c + 2]++; } for (int i = 2; i < GN * GN + 2; i++) GI[i] += GI[i - 1];
  for (int i = 0; i < N; i++) { int c = CELDA(i); if (c >= 0) GD[GI[c + 1]++] = i; }
  return M;
}
// ---------- 2. Distancia a la calle más cercana en cada dirección ----------
#define NB 12
#define CEL 10.f
static u8 *F[NB]; static int W; // en octavos de celda
EXP("campos") void campos(void) {
  W = fl(2 * LADO / CEL) + 1; for (int b = 0; b < NB; b++) { F[b] = NUEVO(u8, W * W); __builtin_memset(F[b], 255, W * W); }
  for (int e = 0; e < M; e++) { if (EC[e] == 1) continue; float a = ang(EY[e], EX[e]); if (a < 0) a += PI; float q = a / PI * NB; int b1 = fl(q) % NB, b2 = (q - fl(q) > .5f ? b1 + 1 : b1 + NB - 1) % NB, n = fl(LA[e] / 6) + 1;
    for (int k = 0; k <= n; k++) { float t = (float)k / n; int c = fl((X[EA[e]] + (X[EB[e]] - X[EA[e]]) * t + LADO) / CEL + .5f), f = fl((Y[EA[e]] + (Y[EB[e]] - Y[EA[e]]) * t + LADO) / CEL + .5f); if (c >= 0 && f >= 0 && c < W && f < W) F[b1][f * W + c] = F[b2][f * W + c] = 0; } }
  for (int b = 0; b < NB; b++) { u8 *g = F[b];
#define BAJA(j, d) { int z = g[j] + d; if (z < m) m = z; }
    for (int y = 1; y < W - 1; y++) for (int x = 1; x < W - 1; x++) { int i = y * W + x, m = g[i]; BAJA(i - 1, 8) BAJA(i - W, 8) BAJA(i - W - 1, 11) BAJA(i - W + 1, 11) g[i] = m; }
    for (int y = W - 2; y > 0; y--) for (int x = W - 2; x > 0; x--) { int i = y * W + x, m = g[i]; BAJA(i + 1, 8) BAJA(i + W, 8) BAJA(i + W + 1, 11) BAJA(i + W - 1, 11) g[i] = m; } }
}
// ---------- Plantillas ----------
typedef struct { int nv, ns; float v[40]; int s[40]; float rara; float w; } Forma;
static Forma FO[260]; static int LI[80], LF[80]; // formas de cada letra distinta: LI..LF ; rivales aparte
static int RI[80], RF[80];
EXP("formas") Forma *formas(void) { return FO; }
EXP("tamForma") int tamForma(void) { return sizeof(Forma); }
EXP("letra") void letra(int k, int a, int b, int c, int d) { LI[k] = a; LF[k] = b; RI[k] = c; RF[k] = d; }
// ---------- 3. Barrido ----------
typedef struct { short f; float w, h, sh; } Def; // forma, ancho, alto, inclinación
#define MD 120
static Def *DE[80]; static int nDE[80]; static int nl, SEQ[14], ESPA[14];
EXP("palabra") void palabra(int n, const int *seq, const int *esp) { nl = n; for (int i = 0; i < n; i++) { SEQ[i] = seq[i]; ESPA[i] = esp[i]; } }
#define TOPE .3f
#define QP .1f
static inline float campo(int b, float x, float y) { int c = (int)((x + LADO) / CEL + .5f), f = (int)((y + LADO) / CEL + .5f); return c < 0 || f < 0 || c >= W || f >= W ? 32 : F[b][f * W + c] * .125f; }
static int bin(float a) { a = a / PI; a -= __builtin_floorf(a); return (int)(a * NB) % NB; }
static float nota1(const Forma *o, float w, float h, float sh, float x, float y, float co, float si, float gth, float H) { // media de separación, en alturas
  float s = 0; int n = 0; for (int i = 0; i < o->ns; i++) { const float *a = o->v + 2 * o->s[2 * i], *b = o->v + 2 * o->s[2 * i + 1]; float ax = a[0] * w + a[1] * sh, ay = a[1] * h, bx = b[0] * w + b[1] * sh, by = b[1] * h, dx = bx - ax, dy = by - ay, l = raiz(dx * dx + dy * dy); int m = fl(l / .12f) + 1, bi = bin(ang(dy, dx) + gth);
    for (int j = 0; j < m; j++) { float t = (j + .5f) / m, u = x + (ax + dx * t) * H, z = y + (ay + dy * t) * H; float q = campo(bi, u * co - z * si, u * si + z * co) * CEL / H; s += q > TOPE ? TOPE : q; n++; } } return s / n;
}
EXP("empieza") void empieza(int nL) {
  static const float AN[3] = { .85f, 1.1f, 1.4f }, AL[2] = { .92f, 1.1f }, IN[3] = { -.17f, 0, .17f };
  for (int k = 0; k < nL; k++) { DE[k] = NUEVO(Def, MD); nDE[k] = 0; for (int f = LI[k]; f < LF[k]; f++) for (int a = 0; a < (FO[f].w > 0 ? 3 : 1); a++) for (int b = 0; b < 2; b++) for (int c = 0; c < 3; c++) if (nDE[k] < MD) DE[k][nDE[k]++] = (Def){ f, FO[f].w * AN[a], AL[b], IN[c] }; }
}
// ---------- Montículo y caminos ----------
typedef struct { float k; int v; } Par; static Par *MO; static int nMO;
static void mete(float k, int v) { int i = nMO++; while (i) { int p = (i - 1) >> 1; if (MO[p].k <= k) break; MO[i] = MO[p]; i = p; } MO[i] = (Par){ k, v }; }
static Par saca(void) { Par r = MO[0], t = MO[--nMO]; int i = 0; for (;;) { int c = 2 * i + 1; if (c >= nMO) break; if (c + 1 < nMO && MO[c + 1].k < MO[c].k) c++; if (MO[c].k >= t.k) break; MO[i] = MO[c]; i = c; } MO[i] = t; return r; }
static float *DI; static int *AN, *SE, *HE, sello; // distancia, tramo por el que se llega, sellos
static int *CS, *VI; static float *CV; static int cs; // coste de tramo con sello
static inline float dSeg(float x, float y, float ax, float ay, float bx, float by) { float vx = bx - ax, vy = by - ay, q = vx * vx + vy * vy, t = q > 0 ? ((x - ax) * vx + (y - ay) * vy) / q : 0; t = t < 0 ? 0 : t > 1 ? 1 : t; vx = x - ax - t * vx; vy = y - ay - t * vy; return raiz(vx * vx + vy * vy); }
// ---------- 4. Ajuste de una letra ----------
#define KC 8
#define FLEX .4f // cuánto pesa que las esquinas se muevan de su sitio
#define ML 300
typedef struct { float ax, ay, bx, by, ux, uy, l; } Seg;
typedef struct { float m, p, c, x0, x1, yb, hr, rot, sucia; int nt, f; int t[ML]; Seg id[20]; int ni; float H, cx, cy; } Version;
static float defecto(const Seg *U, int nu, const Seg *V, int nv, float H, float *p93) { // parecido en alturas de letra: lo que falta, lo que sobra y lo que se tuerce
  static float d[4000], w[4000]; int n = 0; for (int q = 0; q < 2; q++) { const Seg *A = q ? V : U, *B = q ? U : V; int na = q ? nv : nu, nb = q ? nu : nv;
    for (int i = 0; i < na; i++) { int m = fl(A[i].l / (.06f * H) + .5f); if (m < 1) m = 1; for (int j = 0; j < m && n < 4000; j++) { float t = (j + .5f) / m, x = A[i].ax + (A[i].bx - A[i].ax) * t, y = A[i].ay + (A[i].by - A[i].ay) * t, r = H; for (int k = 0; k < nb; k++) { float z = dSeg(x, y, B[k].ax, B[k].ay, B[k].bx, B[k].by); if (z >= r) continue; float s = fab(A[i].ux * B[k].uy - A[i].uy * B[k].ux); if (s > .17f) z += .22f * H * (s - .17f); if (z < r) r = z; } d[n] = r / H; w[n++] = A[i].l / m; } } }
  float s = 0, T = 0; for (int i = 0; i < n; i++) { s += d[i] * d[i] * w[i]; T += w[i]; }
  if (p93) { float a = 0, b = 1; for (int k = 0; k < 9; k++) { float c = (a + b) / 2, z = 0; for (int i = 0; i < n; i++) if (d[i] <= c) z += w[i]; if (z >= .93f * T) b = c; else a = c; } *p93 = b; } return raiz(s / T);
}
static void idealSeg(const Forma *o, const float *m, Seg *S) { // m: afín [xx xy x0 yx yy y0]
  for (int i = 0; i < o->ns; i++) { const float *a = o->v + 2 * o->s[2 * i], *b = o->v + 2 * o->s[2 * i + 1]; Seg *s = S + i; s->ax = m[0] * a[0] + m[1] * a[1] + m[2]; s->ay = m[3] * a[0] + m[4] * a[1] + m[5]; s->bx = m[0] * b[0] + m[1] * b[1] + m[2]; s->by = m[3] * b[0] + m[4] * b[1] + m[5]; float x = s->bx - s->ax, y = s->by - s->ay; s->l = raiz(x * x + y * y); s->ux = s->l > 0 ? x / s->l : 0; s->uy = s->l > 0 ? y / s->l : 0; }
}
static int ajusta(const Forma *o, const float *mA, float H, float th, Version *V) {
  Seg S[20]; idealSeg(o, mA, S); int cn[20][KC], nc[20]; float cd[20][KC], TAU = .06f * H; float P[40];
  for (int i = 0; i < o->nv; i++) { P[2 * i] = mA[0] * o->v[2 * i] + mA[1] * o->v[2 * i + 1] + mA[2]; P[2 * i + 1] = mA[3] * o->v[2 * i] + mA[4] * o->v[2 * i + 1] + mA[5]; }
  for (int i = 0; i < o->nv; i++) { float r = .17f * H; static int bn[3000]; static float bd[3000]; int n = 0, a0 = fl((P[2 * i] - r + LADO) / GC), a1 = fl((P[2 * i] + r + LADO) / GC), b0 = fl((P[2 * i + 1] - r + LADO) / GC), b1 = fl((P[2 * i + 1] + r + LADO) / GC);
    for (int b = b0; b <= b1; b++) for (int a = a0; a <= a1; a++) { if (a < 0 || b < 0 || a >= GN || b >= GN) continue; for (int z = GI[b * GN + a]; z < GI[b * GN + a + 1]; z++) { int q = GD[z]; float x = X[q] - P[2 * i], y = Y[q] - P[2 * i + 1], d = raiz(x * x + y * y); if (AI[q + 1] - AI[q] != 2) d *= .85f; if (d < r && n < 3000) { bn[n] = q; bd[n++] = d; } } }
    nc[i] = 0; while (nc[i] < KC) { int m = -1; for (int z = 0; z < n; z++) if (bn[z] >= 0 && (m < 0 || bd[z] < bd[m])) m = z; if (m < 0) break; int q = bn[m]; bn[m] = -1; int ok = 1; for (int z = 0; z < nc[i]; z++) { float x = X[cn[i][z]] - X[q], y = Y[cn[i][z]] - Y[q]; if (x * x + y * y < .035f * H * .035f * H) { ok = 0; break; } } if (ok) { cn[i][nc[i]] = q; cd[i][nc[i]++] = bd[m]; } } if (!nc[i]) return 0; }
  static float co[20][KC][KC]; static int pas[20][KC][KC][160]; static short np[20][KC][KC];
  for (int s = 0; s < o->ns; s++) { int a = o->s[2 * s], b = o->s[2 * s + 1]; Seg *g = S + s; cs++; int alguno = 0;
    for (int i = 0; i < nc[a]; i++) { if (VI[cn[a][i]] == cs) { for (int j = 0; j < nc[b]; j++) co[s][i][j] = 1e9f; continue; } sello++; int falta = nc[b]; nMO = 0; int o0 = cn[a][i]; DI[o0] = 0; SE[o0] = sello; AN[o0] = -1; mete(0, o0); for (int j = 0; j < nc[b]; j++) co[s][i][j] = 1e9f;
      while (nMO && falta) { Par t = saca(); int n = t.v; if (HE[n] == sello) continue; HE[n] = sello; for (int j = 0; j < nc[b]; j++) if (cn[b][j] == n) { co[s][i][j] = t.k; falta--; }
        for (int z = AI[n]; z < AI[n + 1]; z++) { int e = AD[z], m = EA[e] == n ? EB[e] : EA[e]; if (HE[m] == sello) continue; if (CS[e] != cs) { CS[e] = cs; float d = dSeg((X[EA[e]] + X[EB[e]]) / 2, (Y[EA[e]] + Y[EB[e]]) / 2, g->ax, g->ay, g->bx, g->by); if (d > .2f * H) CV[e] = 1e9f; else { float r = d / TAU, x = EX[e] * g->uy - EY[e] * g->ux; CV[e] = LA[e] * (.3f + r * r + 1.2f * x * x) * (EC[e] == 1 ? 3 : EC[e] == 2 ? 1.1f : 1) + .4f; } } if (CV[e] > 1e8f) continue;
          float k = t.k + CV[e]; if (SE[m] != sello || k < DI[m]) { SE[m] = sello; DI[m] = k; AN[m] = e; mete(k, m); } } }
      for (int j = 0; j < nc[b]; j++) { if (co[s][i][j] > 1e8f) continue; int n = cn[b][j], c = 0; while (n != o0 && c < 160) { int e = AN[n]; pas[s][i][j][c++] = e; n = EA[e] == n ? EB[e] : EA[e]; } if (n != o0) co[s][i][j] = 1e9f; else alguno = 1; np[s][i][j] = c; }
      if (falta == nc[b]) { static int pi[6000]; int k = 0; pi[k++] = o0; VI[o0] = cs; while (k) { int n = pi[--k]; for (int z = AI[n]; z < AI[n + 1]; z++) { int e = AD[z], m = EA[e] == n ? EB[e] : EA[e]; if (VI[m] != cs && CS[e] == cs && CV[e] < 1e8f && k < 6000) { VI[m] = cs; pi[k++] = m; } } } } }
    if (!alguno) return 0; } // un trazo sin camino: no hay letra
  int el[20], me[20]; float mc = 1e9f;
  for (int ar = 0; ar < 3; ar++) { for (int i = 0; i < o->nv; i++) el[i] = (ar * (i + 1)) % nc[i] * (ar > 0); float tot = 0;
    for (int it = 0; it < 6; it++) { int cam = 0; for (int v = 0; v < o->nv; v++) { int bj = el[v]; float bc = 1e18f; for (int c = 0; c < nc[v]; c++) { float d = cd[v][c] / (.1f * H), s = .25f * H * d * d; for (int z = 0; z < o->ns; z++) { int a = o->s[2 * z], b = o->s[2 * z + 1]; if (a == v) s += co[z][c][el[b]]; else if (b == v) s += co[z][el[a]][c]; } if (s < bc) { bc = s; bj = c; } } if (bj != el[v]) { el[v] = bj; cam = 1; } } if (!cam) break; }
    for (int v = 0; v < o->nv; v++) { float d = cd[v][el[v]] / (.1f * H); tot += .25f * H * d * d; } for (int z = 0; z < o->ns; z++) tot += co[z][el[o->s[2 * z]]][el[o->s[2 * z + 1]]]; if (tot < mc) { mc = tot; for (int v = 0; v < o->nv; v++) me[v] = el[v]; } }
  if (mc > 1e8f) return 0;
  // Tramos usados, sin repetir, y giros de más (garabatos)
  V->nt = 0; V->sucia = 0; cs++; static Seg R[ML]; for (int z = 0; z < o->ns; z++) { int a = me[o->s[2 * z]], b = me[o->s[2 * z + 1]], n = np[z][a][b]; float ux = 0, uy = 0; int cur = cn[o->s[2 * z + 1]][b]; for (int i = 0; i < n; i++) { int e = pas[z][a][b][i], sg = EA[e] == cur ? 1 : -1; float x = sg * EX[e], y = sg * EY[e]; cur = sg > 0 ? EB[e] : EA[e]; if (i) { float t = fab(ang(ux * y - uy * x, ux * x + uy * y)) * 180 / PI; if (t > 20) V->sucia += t; } ux = x; uy = y; if (CS[e] != cs) { CS[e] = cs; if (V->nt >= ML) return 0; Seg *r = R + V->nt; r->ax = X[EA[e]]; r->ay = Y[EA[e]]; r->bx = X[EB[e]]; r->by = Y[EB[e]]; r->ux = EX[e]; r->uy = EY[e]; r->l = LA[e]; V->t[V->nt++] = e; } } }
  if (!V->nt) return 0;
  // Letra ideal reajustada a lo que ha salido: la afín que mejor casa los vértices, si no la deforma demasiado
  float best = defecto(S, o->ns, R, V->nt, H, &V->p); V->ni = o->ns; for (int i = 0; i < o->ns; i++) V->id[i] = S[i]; float mU[6]; for (int i = 0; i < 6; i++) mU[i] = mA[i];
  if (o->w > 0) { double a[3][3] = { { 0 } }, bx[3] = { 0 }, by[3] = { 0 }; // con un poco de apego a la colocación inicial
    for (int i = 0; i < o->nv; i++) { double q[3] = { o->v[2 * i], o->v[2 * i + 1], 1 }; for (int u = 0; u < 3; u++) { for (int w = 0; w < 3; w++) a[u][w] += q[u] * q[w] * 1.25; bx[u] += q[u] * (X[cn[i][me[i]]] + .25 * P[2 * i]); by[u] += q[u] * (Y[cn[i][me[i]]] + .25 * P[2 * i + 1]); } }
    double D = a[0][0] * (a[1][1] * a[2][2] - a[1][2] * a[2][1]) - a[0][1] * (a[1][0] * a[2][2] - a[1][2] * a[2][0]) + a[0][2] * (a[1][0] * a[2][1] - a[1][1] * a[2][0]);
    if (D > 1e-6) { float m[6]; for (int f = 0; f < 2; f++) { double *b = f ? by : bx; for (int c = 0; c < 3; c++) { double z[3][3]; for (int u = 0; u < 3; u++) for (int w = 0; w < 3; w++) z[u][w] = w == c ? b[u] : a[u][w]; m[3 * f + c] = (float)((z[0][0] * (z[1][1] * z[2][2] - z[1][2] * z[2][1]) - z[0][1] * (z[1][0] * z[2][2] - z[1][2] * z[2][0]) + z[0][2] * (z[1][0] * z[2][1] - z[1][1] * z[2][0])) / D); } }
      float w = raiz(m[0] * m[0] + m[3] * m[3]), rot = ang(m[3], m[0]) - th, hh = (m[0] * m[4] - m[1] * m[3]) / w, sh = (m[0] * m[1] + m[3] * m[4]) / w; rot -= 2 * PI * __builtin_floorf(rot / (2 * PI) + .5f); w /= H; hh /= H; sh /= H; // m[0..]: anchura unidad = 1 (x de 0 a 1)
      if (fab(rot) < .17f && hh > .72f && hh < 1.3f && fab(sh) < .34f && w > .68f * o->w && w < 1.65f * o->w) { Seg S2[20]; float p; idealSeg(o, m, S2); float d = defecto(S2, o->ns, R, V->nt, H, &p); if (d < best) { best = d; V->p = p; for (int i = 0; i < o->ns; i++) V->id[i] = S2[i]; for (int i = 0; i < 6; i++) mU[i] = m[i]; } } } }
  // Una persona lee igual una letra con las esquinas algo movidas si los trazos son rectos: se mide con las esquinas en su sitio real, más un recargo por cuánto se han movido
  { float r2 = 0, md = 0, q[40]; int ok = 1; for (int i = 0; i < o->nv; i++) { q[2 * i] = X[cn[i][me[i]]]; q[2 * i + 1] = Y[cn[i][me[i]]]; float x = mU[0] * o->v[2 * i] + mU[1] * o->v[2 * i + 1] + mU[2] - q[2 * i], y = mU[3] * o->v[2 * i] + mU[4] * o->v[2 * i + 1] + mU[5] - q[2 * i + 1], d = (x * x + y * y) / (H * H); r2 += d / o->nv; md = mx(md, d); }
    Seg S3[20]; for (int i = 0; i < o->ns; i++) { int a = o->s[2 * i], b = o->s[2 * i + 1]; Seg *s = S3 + i; s->ax = q[2 * a]; s->ay = q[2 * a + 1]; s->bx = q[2 * b]; s->by = q[2 * b + 1]; float x = s->bx - s->ax, y = s->by - s->ay; s->l = raiz(x * x + y * y); if (s->l < .55f * V->id[i].l) { ok = 0; break; } s->ux = x / s->l; s->uy = y / s->l; if (s->ux * V->id[i].ux + s->uy * V->id[i].uy < (V->id[i].l > .45f * H ? .94f : .9f)) { ok = 0; break; } }
    if (ok) { float p, d = defecto(S3, o->ns, R, V->nt, H, &p); d = raiz(d * d + FLEX * FLEX * r2); if (d < best) { best = d; V->p = p + .3f * raiz(md); for (int i = 0; i < o->ns; i++) V->id[i] = S3[i]; } } }
  V->m = best; V->H = H; float ct = cose(th), st = sen(th); V->x0 = 1e9f; V->x1 = -1e9f; for (int i = 0; i < V->nt; i++) for (int k = 0; k < 2; k++) { float x = k ? R[i].bx : R[i].ax, y = k ? R[i].by : R[i].ay, u = x * ct + y * st; V->x0 = mn(V->x0, u); V->x1 = mx(V->x1, u); }
  V->rot = o->w > 0 ? ang(mU[3], mU[0]) - th : ang(mU[4], mU[1]) - PI / 2 - th; V->rot -= 2 * PI * __builtin_floorf(V->rot / (2 * PI) + .5f); { float x = mU[2] + .5f * mU[0], y = mU[5] + .5f * mU[3]; V->yb = -x * st + y * ct; float x1 = mU[1], y1 = mU[4]; V->hr = (-x1 * st + y1 * ct) / H; }
  return 1;
}
// Se confunde con otra letra: lo dibujado se parece igual o más a la rival colocada en el mismo sitio
static int confunde(int k, const Version *V, float th) {
  static Seg R[ML]; float ct = cose(th), st = sen(th); for (int i = 0; i < V->nt; i++) { int e = V->t[i]; R[i] = (Seg){ X[EA[e]], Y[EA[e]], X[EB[e]], Y[EB[e]], EX[e], EY[e], LA[e] }; }
  float x0 = 1e9f, x1 = -1e9f, y0 = 1e9f, y1 = -1e9f; for (int i = 0; i < V->ni; i++) for (int j = 0; j < 2; j++) { float x = j ? V->id[i].bx : V->id[i].ax, y = j ? V->id[i].by : V->id[i].ay, u = x * ct + y * st, v = -x * st + y * ct; x0 = mn(x0, u); x1 = mx(x1, u); y0 = mn(y0, v); y1 = mx(y1, v); }
  for (int f = RI[k]; f < RF[k]; f++) { float w = x1 - x0, h = y1 - y0, m[6] = { w * ct, -h * st, x0 * ct - y0 * st, w * st, h * ct, x0 * st + y0 * ct }; Seg S[20]; idealSeg(&FO[f], m, S); if (defecto(S, FO[f].ns, R, V->nt, V->H, 0) < V->m + .012f) return 1; } return 0;
}
// ---------- 5 y 6. Palabra completa ----------
#define MS 9000
typedef struct { float med, peor, pp, metros, giro, h, lejos, nota, sucio, rara, x, y; int cl, n; int nodo[MS], tramo[MS]; } Salida;
static Salida *SA; static int nSA; static u8 *EL; // EL: a qué letra pertenece cada tramo (l+1)
static int ruta[MS], rutaT[MS], nr;
static int empuja(int n, int e) { if (nr >= MS) return 0; ruta[nr] = n; rutaT[nr++] = e; return 1; }
// Recorre todos los tramos t (nt) desde s hasta f repitiendo lo mínimo. s o f = -1: libres.
static int anda(const int *t, int nt, int s, int f) {
  static int no[2 * ML + 2], gr[2 * ML + 2]; int n = 0;
  int a[ML * 3], b[ML * 3], e[ML * 3], m = nt; for (int i = 0; i < nt; i++) { for (int k = 0; k < 2; k++) { int v = k ? EB[t[i]] : EA[t[i]], j = 0; while (j < n && no[j] != v) j++; if (j == n) { no[n] = v; gr[n++] = 0; } gr[j]++; if (k) b[i] = j; else a[i] = j; } e[i] = t[i]; }
  int si = -1, fi = -1; for (int i = 0; i < n; i++) { if (no[i] == s) si = i; if (no[i] == f) fi = i; } if ((s >= 0 && si < 0) || (f >= 0 && fi < 0)) return 0;
  int im[24], k = 0; for (int i = 0; i < n; i++) { int g = gr[i] + (i == si) + (i == fi); if (g & 1) { if (k >= 16) return 0; im[k++] = i; } }
  static float d[16][2 * ML + 2]; static int de[16][2 * ML + 2];
  for (int i = 0; i < k; i++) { for (int j = 0; j < n; j++) d[i][j] = 1e9f; d[i][im[i]] = 0; de[i][im[i]] = -1; for (int cam = 1; cam;) { cam = 0; for (int z = 0; z < nt; z++) { float l = LA[t[z]]; if (d[i][a[z]] + l < d[i][b[z]] - .001f) { d[i][b[z]] = d[i][a[z]] + l; de[i][b[z]] = z; cam = 1; } if (d[i][b[z]] + l < d[i][a[z]] - .001f) { d[i][a[z]] = d[i][b[z]] + l; de[i][a[z]] = z; cam = 1; } } } }
  // Emparejar los nudos impares; con un extremo libre, uno se queda sin pareja y es la salida (o la llegada)
  int libre = (s < 0) + (f < 0); static float C[1 << 16][3]; static u32 Q[1 << 16][3]; int full = 1 << k; if (libre == 0 && (k & 1)) return 0;
  for (int q = 0; q < full; q++) for (int z = 0; z < 3; z++) C[q][z] = 1e9f; C[0][0] = 0;
  for (int q = 0; q < full - 1; q++) { int i = 0; while (q >> i & 1) i++; for (int z = 0; z <= libre; z++) { if (C[q][z] > 1e8f) continue; if (z < libre) { int r = q | 1 << i; if (C[q][z] < C[r][z + 1]) { C[r][z + 1] = C[q][z]; Q[r][z + 1] = q | i << 16 | 31u << 24; } } for (int j = i + 1; j < k; j++) if (!(q >> j & 1)) { int r = q | 1 << i | 1 << j; float c = C[q][z] + d[i][im[j]]; if (c < C[r][z]) { C[r][z] = c; Q[r][z] = q | i << 16 | j << 24; } } } }
  int q = full - 1, z = 0; float mj = 1e9f; for (int i = 0; i <= libre; i++) if (C[q][i] < mj && ((libre == 1 && i == 1) || (libre == 2 && i != 1) || libre == 0 || k == 0)) { mj = C[q][i]; z = i; } if (mj > 1e8f) return 0;
  int sueltos[2], ns = 0; while (q) { u32 r = Q[q][z]; int i = r >> 16 & 255, j = r >> 24; q = r & 0xffff; if (j == 31) { sueltos[ns++] = im[i]; z--; } else { int v = im[j]; while (v != im[i]) { int g = de[i][v]; if (m >= ML * 3) return 0; a[m] = a[g]; b[m] = b[g]; e[m++] = t[g]; v = a[g] == v ? b[g] : a[g]; } } }
  if (si < 0) si = ns ? sueltos[0] : fi >= 0 ? fi : a[0];
  // Camino de Euler, sin dar media vuelta donde no hace falta
  static int pila[ML * 3 + 2], pt[ML * 3 + 2], sal[ML * 3 + 2], st[ML * 3 + 2]; static u8 us[ML * 3]; for (int i = 0; i < m; i++) us[i] = 0; static int hd[2 * ML + 3], hl[ML * 6]; for (int i = 0; i <= n; i++) hd[i] = 0; for (int i = 0; i < m; i++) { hd[a[i] + 1]++; hd[b[i] + 1]++; } for (int i = 0; i < n; i++) hd[i + 1] += hd[i]; static int hp[2 * ML + 3]; for (int i = 0; i < n; i++) hp[i] = hd[i]; for (int i = 0; i < m; i++) { hl[hp[a[i]]++] = i; hl[hp[b[i]]++] = i; }
  int h = 0, o = 0; pila[0] = si; pt[0] = -1; h = 1; while (h) { int v = pila[h - 1], w = pt[h - 1], x = -1; float bx = -9; float ux = 0, uy = 0; if (w >= 0) { int g = e[w], sg = no[v] == EB[g] ? 1 : -1; ux = sg * EX[g]; uy = sg * EY[g]; } for (int i = hd[v]; i < hd[v + 1]; i++) { int g = hl[i]; if (us[g]) continue; int sg = no[v] == EA[e[g]] ? 1 : -1; float p = w >= 0 && e[g] == e[w] ? -5 : ux * sg * EX[e[g]] + uy * sg * EY[e[g]]; if (p > bx) { bx = p; x = g; } } if (x >= 0) { us[x] = 1; pila[h] = a[x] == v ? b[x] : a[x]; pt[h++] = x; } else { sal[o] = v; st[o++] = w; h--; } }
  if (o != m + 1) return 0; // la letra quedaría partida
  // sal va del final al principio
  if (fi >= 0 && sal[0] != fi) return 0; for (int i = o - 1; i >= 0; i--) { if (nr && i == o - 1 && ruta[nr - 1] == no[sal[i]]) continue; if (!empuja(no[sal[i]], i == o - 1 ? -1 : e[st[i]])) return 0; }
  return 1;
}
static int cuenta[40]; EXP("cuentas") int *cuentas(void) { return cuenta; }
#define VX 500
static Version *VE[14]; static int nV[14]; // versiones comprobadas para cada posición de la palabra
static float *TB[80]; static short *TC[80]; static int gu, gv; static float gq, gxm, gym; // tablas del barrido, por letra
// Barrido de una letra: en cada sitio, la mejor forma y su separación media de las calles
static void tabla(int k, float th, float H) {
  float co = cose(th), si = sen(th), q = gq; int nu = gu, nv = gv, T = nu * nv; float corte = CEL / H * .125f; float *t = TB[k]; short *c = TC[k]; for (int i = 0; i < T; i++) t[i] = 9;
  for (int d = 0; d < nDE[k]; d++) { const Def *D = &DE[k][d]; const Forma *o = &FO[D->f]; float ux[80], uy[80]; const u8 *cb[80]; int n = 0;
    for (int i = 0; i < o->ns; i++) { const float *a = o->v + 2 * o->s[2 * i], *b = o->v + 2 * o->s[2 * i + 1]; float ax = a[0] * D->w + a[1] * D->sh, ay = a[1] * D->h, dx = b[0] * D->w + b[1] * D->sh - ax, dy = b[1] * D->h - ay, l = raiz(dx * dx + dy * dy); int m = fl(l / .22f) + 1, bi = bin(ang(dy, dx) + th); for (int z = 0; z < m && n < 80; z++) { float x = (ax + dx * (z + .5f) / m) * H, y = (ay + dy * (z + .5f) / m) * H; ux[n] = (x * co - y * si) / CEL; uy[n] = (x * si + y * co) / CEL; cb[n++] = F[bi]; } }
    int or[80], m = 0; for (int a = 0; a < 3; a++) for (int i = a; i < n; i += 3) or[m++] = i; float vx[80], vy[80]; const u8 *vb[80]; for (int i = 0; i < n; i++) { vx[i] = ux[or[i]]; vy[i] = uy[or[i]]; vb[i] = cb[or[i]]; }
    float lim = .1f * n / corte; int tp = (int)(TOPE / corte); int lm = (int)lim; float extra = .008f * fab(D->sh) / .17f + .01f * o->rara; int fin = nu - fl(D->w * H / q);
    for (int v = 0; v < nv; v++) { float y = -gym + v * q, bx = (-gxm * co - y * si + LADO) / CEL + .5f, by = (-gxm * si + y * co + LADO) / CEL + .5f, px = q * co / CEL, py = q * si / CEL;
      for (int u = 0; u < fin; u++) { float X0 = bx + u * px, Y0 = by + u * py; int s = 0, z = 0; for (; z < n; z++) { int a = (int)(X0 + vx[z]), b = (int)(Y0 + vy[z]); if ((unsigned)a >= (unsigned)W || (unsigned)b >= (unsigned)W) break; int r = vb[z][b * W + a]; s += r > tp ? tp : r; if (s > lm) break; } if (z < n) continue; float r = s * corte / n + extra; int p = v * nu + u; if (r < t[p]) { t[p] = r; c[p] = d; } } } }
}
static u8 *MA; // sitios donde interesa buscar
// Comprueba con caminos reales los sitios marcados de una posición de la palabra, de mejor a peor
static void cataloga(int l, float th, float H, int maxi, int blo) {
  int k = SEQ[l], nu = gu, nv = gv; float co = cose(th), si = sen(th), q = gq; float *t = TB[k]; short *c = TC[k]; nV[l] = 0;
  static int or[12000]; static float os[12000]; int n = 0; for (int v0 = 0; v0 < nv; v0 += blo) for (int u0 = 0; u0 < nu; u0 += blo) { int b = -1; for (int v = v0; v < v0 + blo && v < nv; v++) for (int u = u0; u < u0 + blo && u < nu; u++) { int p = v * nu + u; if (t[p] < 9 && MA[p] && (b < 0 || t[p] < t[b])) b = p; } if (b >= 0 && n < 12000) { or[n] = b; os[n++] = t[b]; } }
  for (int g = n / 2; g > 0; g /= 2) for (int i = g; i < n; i++) { float s = os[i]; int o = or[i], j = i; while (j >= g && os[j - g] > s) { os[j] = os[j - g]; or[j] = or[j - g]; j -= g; } os[j] = s; or[j] = o; }
  for (int i = 0; i < n && i < maxi && nV[l] < VX; i++) { float px = -gxm + (or[i] % nu) * q, py = -gym + (or[i] / nu) * q; const Def *D = &DE[k][c[or[i]]]; const Forma *o = &FO[D->f];
    float v[6] = { px, py, D->w, D->h, D->sh, 0 }, ps[6] = { .05f * H, .05f * H, .08f, .06f, .07f, .06f }, s = nota1(o, v[2], v[3], v[4], px, py, co, si, th, H) + .008f * fab(v[4]) / .12f;
    for (int it = 0; it < 3; it++) { for (int z = 0; z < 6; z++) { if (z == 2 && o->w <= 0) continue; for (int g = -1; g <= 1; g += 2) { float a = v[z]; v[z] = a + g * ps[z]; if (v[3] < .8f || v[3] > 1.24f || fab(v[4]) > .28f || fab(v[5]) > .16f) { v[z] = a; continue; } float t2 = th + v[5], c2 = cose(t2), s2 = sen(t2), wx = v[0] * co - v[1] * si, wy = v[0] * si + v[1] * co, r = nota1(o, v[2], v[3], v[4], wx * c2 + wy * s2, -wx * s2 + wy * c2, c2, s2, t2, H) + .008f * fab(v[4]) / .12f + .06f * fab(v[5]); if (r < s - 1e-4f) { s = r; break; } else v[z] = a; } } for (int z = 0; z < 6; z++) ps[z] *= .55f; }
    float t2 = th + v[5], c2 = cose(t2), s2 = sen(t2), wx = v[0] * co - v[1] * si, wy = v[0] * si + v[1] * co, w = (o->w > 0 ? v[2] : 0), m[6] = { w * H * c2, (v[4] * c2 - v[3] * s2) * H, wx, w * H * s2, (v[4] * s2 + v[3] * c2) * H, wy };
    Version *V = &VE[l][nV[l]]; if (!ajusta(o, m, H, th, V)) { cuenta[1]++; continue; } if (V->m > .085f || V->p > .2f || V->sucia > 700 || fab(V->rot) > .25f) { cuenta[2]++; continue; } V->f = D->f; if (confunde(k, V, th)) { cuenta[3]++; continue; }
    V->c = 10 * V->m + 60 * V->m * V->m + 1.2f * mx(0, V->p - .08f) + .2f * mx(0, V->sucia - 150) / 600 + .3f * o->rara + .5f * fab(V->rot); V->cx = (V->x0 + V->x1) / 2; V->cy = V->yb;
    int rep = 0; for (int j = 0; j < nV[l] && !rep; j++) { Version *a = &VE[l][j]; if (fab(a->x0 - V->x0) < 6 && fab(a->x1 - V->x1) < 6 && fab(a->yb - V->yb) < 10 && fab(a->m - V->m) < .004f) rep = 1; } if (!rep) { nV[l]++; cuenta[0]++; } }
}
// ¿Pueden ir seguidas? A a la izquierda de B: en fila, separadas y de tamaño parecido. Devuelve el coste, o 1e9
static float vecinas(const Version *A, const Version *B, float e, float H) {
  float g = (B->x0 - A->x1) / H; if (g < .14f + e * .7f || g > 1.f + e) return 1e9f; float dy = fab(B->yb - A->yb) / H; if (dy > .28f) return 1e9f; float dt = fab((B->yb + B->hr * H) - (A->yb + A->hr * H)) / H; if (dt > .38f) return 1e9f;
  return .35f * fab(g - .42f - e) + 1.2f * mx(0, dy - .05f) + .8f * mx(0, dt - .06f) + .6f * mx(0, fab(B->hr - A->hr) - .06f) + .5f * fab(B->rot - A->rot);
}
// Marca los sitios al lado de las letras ya encontradas de la posición l; dir: 1 a la derecha, -1 a la izquierda
static void marca(int l, int dir, float H) {
  __builtin_memset(MA, 0, gu * gv); int o = l + dir, k = SEQ[o]; float e = ESPA[dir > 0 ? o : l] * QP, w0 = 9, w1 = 0; for (int d = 0; d < nDE[k]; d++) { w0 = mn(w0, DE[k][d].w); w1 = mx(w1, DE[k][d].w); }
  for (int i = 0; i < nV[l]; i++) { Version *V = &VE[l][i]; float a, b; if (dir > 0) { a = V->x1 + (.14f + .7f * e - .15f) * H; b = V->x1 + (1.f + e + .12f) * H; } else { a = V->x0 - (1.f + e + w1 + .12f) * H; b = V->x0 - (.14f + .7f * e + w0 - .15f) * H; }
    int u0 = fl((a + gxm) / gq), u1 = fl((b + gxm) / gq) + 1, v0 = fl((V->yb - .3f * H + gym) / gq), v1 = fl((V->yb + .3f * H + gym) / gq) + 1; if (u0 < 0) u0 = 0; if (v0 < 0) v0 = 0; for (int v = v0; v <= v1 && v < gv; v++) for (int u = u0; u <= u1 && u < gu; u++) MA[v * gu + u] = 1; }
}
static void filtra(int l, int r, float H) { // en l, quita las que no tienen vecina en r
  float e = ESPA[l > r ? l : r] * QP; int n = 0; for (int i = 0; i < nV[l]; i++) { int ok = 0; for (int j = 0; j < nV[r] && !ok; j++) if (vecinas(l < r ? &VE[l][i] : &VE[r][j], l < r ? &VE[r][j] : &VE[l][i], e, H) < 1e8f) ok = 1; if (ok) { if (n != i) VE[l][n] = VE[l][i]; n++; } } nV[l] = n;
}
static int reune(int nL, float th, float H, float rad, float ancho, int maxi) { // llena VE/nV; 0 si no hay palabra posible
  gq = .12f * H; gxm = rad + ancho * H / 2; gym = rad + .2f * H; gu = fl(2 * gxm / gq); gv = fl(2 * gym / gq) + 1; int T = gu * gv; MA = NUEVO(u8, T); float dif[80];
  for (int k = 0; k < nL; k++) { TB[k] = NUEVO(float, T); TC[k] = NUEVO(short, T); tabla(k, th, H); float n = 0; for (int i = 0; i < T; i++) { float z = TB[k][i]; if (z < .045f) n += .045f - z; } dif[k] = n; int cer = 0; const Forma *o = &FO[LI[k]]; if (o->ns >= o->nv) cer = 1; if (cer) dif[k] *= .3f; } // las letras cerradas son las más difíciles
  int a = 0; for (int l = 1; l < nl; l++) if (dif[SEQ[l]] < dif[SEQ[a]] || (dif[SEQ[l]] == dif[SEQ[a]] && fab(l - (nl - 1) * .5f) < fab(a - (nl - 1) * .5f))) a = l;
  __builtin_memset(MA, 1, T); cataloga(a, th, H, maxi, 2); if (!nV[a]) return 0;
  int i = a, d = a; while (i > 0 || d < nl - 1) { int izq; if (i == 0) izq = 0; else if (d == nl - 1) izq = 1; else izq = dif[SEQ[i - 1]] < dif[SEQ[d + 1]];
    if (izq) { marca(i, -1, H); cataloga(i - 1, th, H, maxi, 1); filtra(i - 1, i, H); i--; if (!nV[i]) return 0; for (int l = i + 1; l <= d; l++) { filtra(l, l - 1, H); if (!nV[l]) return 0; } }
    else { marca(d, 1, H); cataloga(d + 1, th, H, maxi, 1); filtra(d + 1, d, H); d++; if (!nV[d]) return 0; for (int l = d - 1; l >= i; l--) { filtra(l, l + 1, H); if (!nV[l]) return 0; } } }
  return 1;
}
#define MC 24
static Version *CA[MC][14]; static float cC[MC]; static int nC;
// Cadenas de letras vecinas: en fila, separadas, de tamaño y giro parecidos
static void encadena(float H, int cuantas) {
  static float D[14][VX]; static short de[14][VX]; nC = 0; for (int j = 0; j < nV[0]; j++) D[0][j] = VE[0][j].c;
  for (int l = 1; l < nl; l++) for (int j = 0; j < nV[l]; j++) { D[l][j] = 1e9f; for (int i = 0; i < nV[l - 1]; i++) { if (D[l - 1][i] > 1e8f) continue; float z = vecinas(&VE[l - 1][i], &VE[l][j], ESPA[l] * QP, H); if (z > 1e8f) continue; float c = D[l - 1][i] + VE[l][j].c + z; if (c < D[l][j]) { D[l][j] = c; de[l][j] = i; } } }
  static u8 us[VX]; int k = nl - 1; for (int j = 0; j < nV[k]; j++) us[j] = 0;
  for (int z = 0; z < cuantas * 4 && nC < cuantas; z++) { int bj = -1; for (int j = 0; j < nV[k]; j++) if (!us[j] && D[k][j] < 1e8f && (bj < 0 || D[k][j] < D[k][bj])) bj = j; if (bj < 0) break; us[bj] = 1; cC[nC] = D[k][bj]; int i = bj; for (int l = k; l >= 0; l--) { CA[nC][l] = &VE[l][i]; i = de[l][i]; }
    int rep = 0; for (int q = 0; q < nC && !rep; q++) { float d = 0; for (int l = 0; l < nl; l++) d += fab(CA[q][l]->cx - CA[nC][l]->cx) + fab(CA[q][l]->cy - CA[nC][l]->cy); if (d < .06f * H * nl) rep = 1; } if (!rep) nC++; }
}
static float PL[14], PS[14], PG[14], PB2[14], PV[14]; static u8 BO[14]; // recargo si el enlace sale o llega en horizontal: letras que así se confunden (la F con la E, la L con una I)
EXP("penas") void penas(const float *a, const float *b, const float *c, const float *c2, const float *c3, const u8 *d) { for (int i = 0; i < nl; i++) { PB2[i] = c2[i]; PV[i] = c3[i]; // c3: enlace que baja recto del pie (la V parece una Y)
    BO[i] = d[i]; // letras con base ancha: si el enlace baja desde una esquina, la C parece una E y la O una P
     PL[i] = a[i]; PS[i] = b[i]; PG[i] = c[i]; } }
// modo 0: enlaces por debajo de las letras, como un subrayado; modo 1: por la base, como en la escritura a mano
static int completa(Version **el, float metros, float g, float H, int modo) {
  float th = g * PI / 180, co = cose(th), si = sen(th); int n = nl;
  float med = 0, peor = 0, pp = 0, rara = 0, su = 0; for (int l = 0; l < n; l++) { Version *v = el[l]; med += v->m / n; peor = mx(peor, v->m); pp = mx(pp, v->p); rara = mx(rara, FO[v->f].rara); su = mx(su, v->sucia); }
  // Enlaces entre letras
  int nt[14]; static int marcas[14 * ML]; int nm = 0; for (int l = 0; l < n; l++) { Version *v = el[l]; for (int i = 0; i < v->nt; i++) { EL[v->t[i]] = l + 1; marcas[nm++] = v->t[i]; } }
  int ok = 1; static int en[14], sl[14]; static int cam[14][900]; float feo = 0, junta = 0, maxj = 0; int llega = 0; cs++; static int usado[14 * 900]; int nus = 0;
  en[0] = -1; for (int l = 0; l + 1 < n && ok; l++) { Version *A = el[l], *B = el[l + 1]; sello++; nMO = 0; float yb = (A->yb + B->yb) / 2, xi = A->x0 - .5f * H, xf = B->x1 + .5f * H;
    // Salidas: el pie por el que se entró; en la primera, cualquiera de abajo
    for (int i = 0; i < A->nt; i++) for (int q = 0; q < 2; q++) { int v = q ? EB[A->t[i]] : EA[A->t[i]]; float y = -X[v] * si + Y[v] * co; if (y > A->yb + .1f * H) continue; if (SE[v] == sello) continue; float c0 = l && v != en[l] ? .3f * H : 0; DI[v] = c0; SE[v] = sello; AN[v] = -1; mete(c0, v); }
    if (l && SE[en[l]] != sello) { DI[en[l]] = 0; SE[en[l]] = sello; AN[en[l]] = -1; mete(0, en[l]); }
    int fin = -1; cs++; while (nMO) { Par t = saca(); int v = t.v; if (HE[v] == sello) continue; HE[v] = sello; if (t.k > 14 * H) break; { float y = -X[v] * si + Y[v] * co; if (y < B->yb + .1f * H) { int z = AI[v]; for (; z < AI[v + 1]; z++) if (EL[AD[z]] == l + 2) break; if (z < AI[v + 1]) { fin = v; break; } } }
      for (int z = AI[v]; z < AI[v + 1]; z++) { int e = AD[z], m = EA[e] == v ? EB[e] : EA[e]; if (HE[m] == sello) continue; if (CS[e] != cs) { CS[e] = cs; float x = (X[EA[e]] + X[EB[e]]) / 2, y = (Y[EA[e]] + Y[EB[e]]) / 2, u = x * co + y * si, w = (-x * si + y * co - yb) / H, k = 1; if (u < xi || u > xf || w > .3f || w < -1.4f) k = 1e9f; else if (EL[e] == l + 1 || EL[e] == l + 2) k = .7f; else if (EL[e]) k = 1e9f; else {
              float ho = fab(EX[e] * si - EY[e] * co), hz = 1 - ho; (void)hz; if (w > .1f) k += 40 * (w - .04f); else if (modo) { if (w < -.35f) k += 4 * (-.35f - w); } else { if (w > -.17f) k += 2.2f * hz; else if (w < -.62f) k += 5 * (-.62f - w); }
              float dm = 9; for (int q = 0; q < 2; q++) { Version *V = q ? B : A; for (int j = 0; j < V->ni; j++) { float d = dSeg(x, y, V->id[j].ax, V->id[j].ay, V->id[j].bx, V->id[j].by) / H; dm = mn(dm, d); } } if (dm < .1f && w > -.06f) k += 6 * (1 - dm / .1f);  k += modo || w < -.2f ? .5f * ho : 0; if (EC[e] == 1) k *= 3; if (EC[e] == 2) k *= 1.1f; } CV[e] = k > 1e8f ? 1e9f : LA[e] * k + .4f; }
        if (CV[e] > 1e8f) continue; float c = t.k + CV[e]; for (int q = 0; q < nus; q++) if (usado[q] == e) { c = t.k + CV[e] * .35f; break; } if (SE[m] != sello || c < DI[m]) { SE[m] = sello; DI[m] = c; AN[m] = e; mete(c, m); } } }
    if (fin < 0) { ok = 0; break; } en[l + 1] = fin; int v = fin, c = 0; while (AN[v] >= 0 && c < 900) { cam[l][c++] = AN[v]; v = EA[AN[v]] == v ? EB[AN[v]] : EA[AN[v]]; } sl[l] = v; nt[l] = c; nus = 0; for (int i = 0; i < c; i++) { if (EL[cam[l][i]] == 0) usado[nus++] = cam[l][i]; } // Fealdad del enlace: lo que baja, lo que sube entre las letras y los rodeos
    // ¿Sale o llega en horizontal, a ras de letra?
    { float antes = junta; int pl[2] = { 0, 0 }; for (int q = 0; q < 2; q++) { float d = 0; int z = q ? fin : v, hay = 0; float ya = 0, xa = 0, yz = 0, xz = 0; for (int i = 0; i < c; i++) { int e = cam[l][q ? i : c - 1 - i], w = EA[e] == z ? EB[e] : EA[e]; if (EL[e]) { z = w; if (hay) break; continue; } if (!hay) { hay = 1; ya = -X[z] * si + Y[z] * co; xa = X[z] * co + Y[z] * si; } z = w; d += LA[e]; yz = -X[z] * si + Y[z] * co; xz = X[z] * co + Y[z] * si; if (d > .16f * H) break; } if (hay && fab(yz - ya) < .6f * fab(xz - xa)) pl[q] = 1; else if (hay) { int L = l + q; Version *V = q ? B : A; if (!BO[L]) junta += PV[L]; else { float a = 1e9f, b = -1e9f; for (int i = 0; i < V->nt; i++) for (int s = 0; s < 2; s++) { int n = s ? EB[V->t[i]] : EA[V->t[i]]; float y = -X[n] * si + Y[n] * co, x = X[n] * co + Y[n] * si; if (y < V->yb + .13f * H) { a = mn(a, x); b = mx(b, x); } } float u = (xa - a) / mx(b - a, 1); junta += u < .22f || u > .78f ? .5f : .1f; } } }
      junta += (pl[0] ? .07f + PS[l] : 0) + (pl[1] ? .07f + PL[l + 1] : 0) + (pl[0] && pl[1] ? PG[l + 1] : 0) + (pl[0] && llega ? PB2[l] : 0); llega = pl[1]; maxj = mx(maxj, junta - antes); }
    { float y0 = 1e9f, y1 = -1e9f, lm = 0, ya = 0, yz = 0, xa = 0, xz = 0; int pr = 1; for (int i = c - 1; i >= 0; i--) { int e = cam[l][i]; if (EL[e]) continue; lm += LA[e]; for (int q = 0; q < 2; q++) { int z = q ? EB[e] : EA[e]; float y = -X[z] * si + Y[z] * co, x = X[z] * co + Y[z] * si; y0 = mn(y0, y); y1 = mx(y1, y); if (pr) { ya = y; xa = x; pr = 0; } yz = y; xz = x; } }
      if (!pr) { float ch = raiz((xz - xa) * (xz - xa) + (yz - ya) * (yz - ya)); feo += .8f * mx(0, lm / (ch + (modo ? .15f : .9f) * H) - 1.05f) + 2.2f * mx(0, (mn(A->yb, B->yb) - y0) / H - (modo ? .1f : .6f)) + (modo ? 0 : .12f) + 4 * mx(0, (y1 - mx(A->yb, B->yb)) / H - .1f) + (v != en[l] && l ? .3f * raiz((X[v] - X[en[l]]) * (X[v] - X[en[l]]) + (Y[v] - Y[en[l]]) * (Y[v] - Y[en[l]])) / H : 0); } } }
  for (int i = 0; i < nm; i++) EL[marcas[i]] = 0;
  if (!ok) return -22; feo /= n > 1 ? n - 1 : 1; if (feo > 1.6f) return -23;
  // Recorrido completo
  nr = 0; for (int l = 0; l < n; l++) { Version *v = el[l]; if (!anda(v->t, v->nt, l ? en[l] : -1, l < n - 1 ? sl[l] : -1)) return -24; if (l < n - 1) { int c = sl[l]; for (int i = nt[l] - 1; i >= 0; i--) { int e = cam[l][i]; c = EA[e] == c ? EB[e] : EA[e]; if (!empuja(c, e)) return -25; } } }
  float tot = 0; for (int i = 1; i < nr; i++) tot += rutaT[i] >= 0 ? LA[rutaT[i]] : 0;
  if (tot < .87f * metros || tot > 1.15f * metros) return -26;
  Salida *S = SA + nSA; S->med = med; S->peor = peor; S->pp = pp; S->metros = tot; S->giro = g; S->h = H; { float x = (el[0]->x0 + el[n - 1]->x1) / 2, y = 0; for (int l = 0; l < n; l++) y += (el[l]->yb + .5f * H) / n; S->x = x * co - y * si; S->y = x * si + y * co; S->lejos = raiz(x * x + y * y); } S->sucio = feo; S->rara = rara; S->n = nr;
  S->nota = 10 * med + 6 * peor + 2 * mx(0, pp - .08f) + .8f * feo + junta / (n > 1 ? n - 1 : 1) + .6f * maxj + .15f * rara + .1f * S->lejos / 1500 + .08f * fab(g) / 36 + 1.f * mx(0, fab(tot / metros - 1) - .03f) + .1f * su / 900;
  for (int i = 0; i < nr; i++) { S->nodo[i] = ruta[i]; S->tramo[i] = rutaT[i]; }
  return 1;
}
EXP("prepara") void prepara(void) { MO = NUEVO(Par, 400000); DI = NUEVO(float, N); AN = NUEVO(int, N); SE = NUEVO(int, N); HE = NUEVO(int, N); cero(SE, 4 * N); cero(HE, 4 * N); CS = NUEVO(int, M); VI = NUEVO(int, N); cero(VI, 4 * N); CV = NUEVO(float, M); cero(CS, 4 * M); EL = NUEVO(u8, M); cero(EL, M); sello = cs = 0; for (int l = 0; l < nl; l++) VE[l] = NUEVO(Version, VX + 1); SA = NUEVO(Salida, 61); nSA = 0; for (int i = 0; i < 40; i++) cuenta[i] = 0; }
// Un ángulo y un tamaño: catálogo, cadenas y palabras completas. Devuelve cuántas palabras van.
EXP("busca") int busca(int nL, float grados, float H, float rad, float ancho, float metros, int maxi, int cadenas) {
  float th = grados * PI / 180; u32 m = tope; if (!reune(nL, th, H, rad, ancho, maxi)) { cuenta[5]++; tope = m; return nSA; }
  encadena(H, cadenas); for (int i = 0; i < nC && nSA < 60; i++) { cuenta[7]++; int r = completa(CA[i], metros, grados, H, 0); float no = r > 0 ? SA[nSA].nota : 1e9f; int r2 = nSA < 59 ? (nSA += r > 0, completa(CA[i], metros, grados, H, 1)) : -1; if (r2 > 0) { if (r > 0) { if (SA[nSA].nota < no) SA[nSA - 1] = SA[nSA]; } else nSA++; } cuenta[r > 0 || r2 > 0 ? 6 : -r2]++; } tope = m; return nSA;
}
EXP("salida") Salida *salida(int i) { return SA + i; }
EXP("xs") float *xs(void) { return X; } EXP("ys") float *ys(void) { return Y; } EXP("origen") int *origen(void) { return EO; } EXP("largos") float *largos(void) { return LA; }
