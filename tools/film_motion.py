"""How the picture moved between two small grey frames, for the flicker checks (numpy only). A camera move is then no change at all: the frame before is laid over this one along the move."""
import numpy as np
_WIN = {}


def _peak(a, b, n=1):
    """shifts (dy, dx) that lay a over b, best first (phase correlation)"""
    k = a.shape
    if k not in _WIN: _WIN[k] = np.outer(np.hanning(k[0] + 2)[1:-1], np.hanning(k[1] + 2)[1:-1]).astype(np.float32)
    w = _WIN[k]; A, B = np.fft.rfft2((a - a.mean()) * w), np.fft.rfft2((b - b.mean()) * w); R = B * np.conj(A); R /= np.abs(R) + 1e-3 * np.abs(R).max() + 1e-6
    r = np.fft.irfft2(R, k); out = []
    for _ in range(n):
        i = np.unravel_index(int(np.argmax(r)), k); out.append(tuple(int(v - s if v > s // 2 else v) for v, s in zip(i, k))); y, x = i; r[max(0, y - 2):y + 3, max(0, x - 2):x + 3] = -9
    return out


def _lay(a, dy, dx):
    """a moved by dy, dx; what comes in from outside repeats the edge"""
    H, W = a.shape[:2]; return a[np.clip(np.arange(H) - dy, 0, H - 1)][:, np.clip(np.arange(W) - dx, 0, W - 1)]


def shifts(a, b, ny=3, nx=4):
    """shift of every tile of the picture (ny x nx, half overlapping), chosen among its own best matches, those of the whole picture and "no move" by the smallest rest"""
    H, W = a.shape; th, tw = 2 * H // (ny + 1), 2 * W // (nx + 1); whole = _peak(a, b, 3); S = np.zeros((ny, nx, 2), int)
    for j in range(ny):
        for i in range(nx):
            y, x = j * th // 2, i * tw // 2; q = b[y:y + th, x:x + tw]; best = None
            for dy, dx in [(0, 0)] + whole + _peak(a[y:y + th, x:x + tw], q, 2):
                e = float(np.abs(a[np.clip(np.arange(y, y + th) - dy, 0, H - 1)][:, np.clip(np.arange(x, x + tw) - dx, 0, W - 1)] - q).mean()) + 0.004 * (abs(dy) + abs(dx))
                if best is None or e < best[0]: best = (e, dy, dx)
            S[j, i] = best[1:]
    return S


def field(S, H, W):
    """a shift for every pixel out of the tile shifts (straight lines between the tile middles): pans, tilts, slides and zooms"""
    ny, nx = S.shape[:2]; y = np.clip((np.arange(H) + 0.5) / H * (ny + 1) - 1, 0, ny - 1); x = np.clip((np.arange(W) + 0.5) / W * (nx + 1) - 1, 0, nx - 1); j, i = np.minimum(y.astype(int), ny - 2), np.minimum(x.astype(int), nx - 2); v, u = (y - j)[:, None, None], (x - i)[None, :, None]; T = S.astype(np.float32)
    return (T[j][:, i] * (1 - v) * (1 - u) + T[j + 1][:, i] * v * (1 - u) + T[j][:, i + 1] * (1 - v) * u + T[j + 1][:, i + 1] * v * u)


def follow(F, *maps):
    """every map moved along the field F (nearest pixel), and where the picture is new (came in from outside)"""
    H, W = F.shape[:2]; y0, x0 = np.arange(H)[:, None] - F[..., 0], np.arange(W)[None, :] - F[..., 1]; new = (y0 < -1) | (y0 > H) | (x0 < -1) | (x0 > W); y = np.clip(np.rint(np.arange(H)[:, None] - F[..., 0]).astype(int), 0, H - 1); x = np.clip(np.rint(np.arange(W)[None, :] - F[..., 1]).astype(int), 0, W - 1); return [m[y, x] for m in maps] + [new]


def rest(a, b, S, B, blk, half=False):
    """what is left of the difference of two frames (H, W, 3) per B x B block when each block may take the best shift among the tile shifts (one pixel of play).
    half: also the shifts half a pixel between them, or a camera that moves half a pixel a frame looks like a swap (one frame back never fits, two frames back do)"""
    best = None; two = lambda x, y: x if y is None else (x + y) / 2
    for dy, dx in {(int(s[0]) + p, int(s[1]) + q) for s in S.reshape(-1, 2) for p in (-1, 0, 1) for q in (-1, 0, 1)} | {(0, 0)}:
        p = _lay(a, dy, dx)
        for q in ([None, _lay(a, dy + 1, dx), _lay(a, dy, dx + 1)] if half else [None]): e = blk(np.abs(two(p, q) - b)); best = e if best is None else np.minimum(best, e)
    return best


def came_in(S, H, W, B):
    """blocks that hold something new: along the move they were outside the picture a frame ago, so there is nothing to compare them with"""
    dy, dx = np.median(S.reshape(-1, 2), 0); y, x = np.arange(H // B) * B - dy, np.arange(W // B) * B - dx; return ((y < -2) | (y + B > H + 2))[:, None] | ((x < -2) | (x + B > W + 2))[None, :]
