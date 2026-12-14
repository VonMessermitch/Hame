import type {HardwareProfile, ReferenceImage} from '../types/studio';
import {createReferenceFromDataUrl} from './imageReconstruction';

function renderCanvasSample(
  width: number,
  height: number,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
): string {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  draw(ctx, width, height);
  return canvas.toDataURL('image/png');
}

export async function generateSampleReferenceSet(
  preset: 'taza' | 'herramienta' | 'jarron' | 'casco_coh' | 'soldado_cod1' | 'casco_4caras',
  profile: HardwareProfile,
): Promise<ReferenceImage[]> {
  if (preset === 'casco_4caras') {
    const drawHelmetView = (view: 'frontal' | 'lateral' | 'trasera' | 'lateral_izq') =>
      renderCanvasSample(320, 320, (ctx, w, h) => {
        ctx.fillStyle = '#E5E8EC';
        ctx.fillRect(0, 0, w, h);

        const grad = ctx.createRadialGradient(145, 115, 16, 160, 150, 115);
        grad.addColorStop(0, '#72805A');
        grad.addColorStop(0.6, '#485438');
        grad.addColorStop(1, '#242C1C');
        ctx.fillStyle = grad;

        if (view === 'frontal' || view === 'trasera') {
          ctx.beginPath();
          ctx.moveTo(64, 190);
          ctx.bezierCurveTo(64, 82, 115, 58, 160, 58);
          ctx.bezierCurveTo(205, 58, 256, 82, 256, 190);
          ctx.quadraticCurveTo(268, 206, 252, 214);
          ctx.quadraticCurveTo(160, 226, 68, 214);
          ctx.quadraticCurveTo(52, 206, 64, 190);
          ctx.closePath();
          ctx.fill();

          ctx.fillStyle = '#34372B';
          ctx.fillRect(70, 174, 180, 14);
          if (view === 'frontal') {
            ctx.fillStyle = '#E2DFCF';
            ctx.beginPath();
            ctx.arc(160, 126, 15, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#485438';
            ctx.beginPath();
            ctx.arc(160, 126, 9, 0, Math.PI * 2);
            ctx.fill();
          } else {
            ctx.fillStyle = '#73654B';
            ctx.fillRect(148, 172, 24, 18);
            ctx.strokeStyle = '#9CA48C';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.moveTo(116, 108);
            ctx.lineTo(148, 120);
            ctx.stroke();
          }
          ctx.strokeStyle = '#4E4332';
          ctx.lineWidth = 9;
          ctx.beginPath();
          ctx.moveTo(92, 214);
          ctx.quadraticCurveTo(160, 272, 228, 214);
          ctx.stroke();
        } else {
          const facingRight = view === 'lateral';
          ctx.save();
          if (!facingRight) {
            ctx.translate(w, 0);
            ctx.scale(-1, 1);
          }
          ctx.beginPath();
          ctx.moveTo(58, 194);
          ctx.bezierCurveTo(64, 80, 125, 58, 176, 58);
          ctx.bezierCurveTo(232, 58, 266, 102, 262, 188);
          ctx.quadraticCurveTo(274, 206, 244, 214);
          ctx.quadraticCurveTo(160, 220, 56, 208);
          ctx.closePath();
          ctx.fill();

          ctx.fillStyle = '#34372B';
          ctx.fillRect(66, 174, 190, 14);
          ctx.fillStyle = '#8B795C';
          ctx.fillRect(146, 172, 18, 18);
          ctx.strokeStyle = '#4E4332';
          ctx.lineWidth = 8;
          ctx.beginPath();
          ctx.moveTo(154, 212);
          ctx.lineTo(154, 266);
          ctx.stroke();
          ctx.restore();
        }
      });

    return Promise.all([
      createReferenceFromDataUrl('casco_frontal.png', drawHelmetView('frontal'), 'frontal', profile),
      createReferenceFromDataUrl('casco_lateral_der.png', drawHelmetView('lateral'), 'lateral', profile),
      createReferenceFromDataUrl('casco_trasera.png', drawHelmetView('trasera'), 'trasera', profile),
      createReferenceFromDataUrl('casco_lateral_izq.png', drawHelmetView('lateral_izq'), 'lateral_izq', profile),
    ]);
  }

  if (preset === 'soldado_cod1') {
    return [
      await createReferenceFromDataUrl(
        'soldado_cod1_apose.jpg',
        '/assets/aistudio/1797132267611_92d2eeeb.jpg',
        'frontal',
        profile,
      ),
    ];
  }

  if (preset === 'casco_coh') {
    const helmetUrl = renderCanvasSample(384, 384, (ctx, w, h) => {
      ctx.fillStyle = '#EAECEF';
      ctx.fillRect(0, 0, w, h);

      // Cúpula casco militar estilo CoH1 / MoHAA con desgaste y sombreado
      const domeGrad = ctx.createRadialGradient(165, 130, 18, 192, 165, 135);
      domeGrad.addColorStop(0, '#6F7D58');
      domeGrad.addColorStop(0.55, '#4A563B');
      domeGrad.addColorStop(1, '#262E1E');

      ctx.fillStyle = domeGrad;
      ctx.beginPath();
      ctx.moveTo(64, 215);
      ctx.bezierCurveTo(64, 92, 128, 62, 192, 62);
      ctx.bezierCurveTo(256, 62, 320, 92, 320, 215);
      ctx.quadraticCurveTo(334, 232, 316, 242);
      ctx.quadraticCurveTo(192, 258, 68, 242);
      ctx.quadraticCurveTo(50, 232, 64, 215);
      ctx.closePath();
      ctx.fill();

      // Visera / borde metálico con desgaste
      ctx.strokeStyle = '#8C947D';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(66, 234);
      ctx.quadraticCurveTo(192, 252, 318, 234);
      ctx.stroke();

      // Correa frontal / banda de tela
      ctx.fillStyle = '#36392C';
      ctx.fillRect(73, 196, 238, 16);
      ctx.fillStyle = '#73654B';
      ctx.fillRect(108, 194, 18, 20);
      ctx.fillRect(256, 194, 18, 20);

      // Emblema frontal pintado desgastado
      ctx.fillStyle = '#D6D3C4';
      ctx.beginPath();
      ctx.arc(192, 140, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#4A563B';
      ctx.beginPath();
      ctx.arc(192, 140, 11, 0, Math.PI * 2);
      ctx.fill();

      // Rayaduras metálicas sutiles
      ctx.strokeStyle = 'rgba(210, 215, 200, 0.35)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(125, 112);
      ctx.lineTo(154, 124);
      ctx.moveTo(232, 102);
      ctx.lineTo(252, 118);
      ctx.stroke();

      // Barboquejo inferior
      ctx.strokeStyle = '#4E4332';
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.moveTo(96, 242);
      ctx.quadraticCurveTo(192, 318, 288, 242);
      ctx.stroke();
    });

    return [await createReferenceFromDataUrl('casco_tactico_coh1.png', helmetUrl, 'unica', profile)];
  }

  if (preset === 'taza') {
    const frontUrl = renderCanvasSample(320, 320, (ctx, w, h) => {
      ctx.fillStyle = '#F3F4F6';
      ctx.fillRect(0, 0, w, h);
      const grad = ctx.createLinearGradient(85, 0, 215, 0);
      grad.addColorStop(0, '#334155');
      grad.addColorStop(0.45, '#64748B');
      grad.addColorStop(1, '#1E293B');
      ctx.fillStyle = grad;
      ctx.fillRect(85, 85, 130, 175);
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 22;
      ctx.beginPath();
      ctx.arc(215, 170, 44, -Math.PI / 2, Math.PI / 2);
      ctx.stroke();
      ctx.fillStyle = '#1E293B';
      ctx.fillRect(92, 255, 116, 12);
    });

    const sideUrl = renderCanvasSample(320, 320, (ctx, w, h) => {
      ctx.fillStyle = '#F3F4F6';
      ctx.fillRect(0, 0, w, h);
      const grad = ctx.createLinearGradient(95, 0, 225, 0);
      grad.addColorStop(0, '#1E293B');
      grad.addColorStop(0.5, '#64748B');
      grad.addColorStop(1, '#334155');
      ctx.fillStyle = grad;
      ctx.fillRect(95, 85, 130, 175);
    });

    const topUrl = renderCanvasSample(320, 320, (ctx, w, h) => {
      ctx.fillStyle = '#F3F4F6';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#334155';
      ctx.beginPath();
      ctx.arc(150, 160, 68, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#1E293B';
      ctx.beginPath();
      ctx.arc(150, 160, 52, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#334155';
      ctx.fillRect(210, 149, 48, 22);
    });

    return Promise.all([
      createReferenceFromDataUrl('taza_frontal.png', frontUrl, 'frontal', profile),
      createReferenceFromDataUrl('taza_lateral.png', sideUrl, 'lateral', profile),
      createReferenceFromDataUrl('taza_superior.png', topUrl, 'superior', profile),
    ]);
  }

  if (preset === 'herramienta') {
    const singleUrl = renderCanvasSample(320, 320, (ctx, w, h) => {
      ctx.fillStyle = '#F1F5F9';
      ctx.fillRect(0, 0, w, h);
      const metal = ctx.createLinearGradient(110, 40, 210, 280);
      metal.addColorStop(0, '#94A3B8');
      metal.addColorStop(0.5, '#475569');
      metal.addColorStop(1, '#1E293B');
      ctx.fillStyle = metal;
      ctx.fillRect(142, 95, 36, 175);
      ctx.beginPath();
      ctx.arc(160, 82, 46, 0.35, Math.PI * 2 - 0.35);
      ctx.fill();
      ctx.fillStyle = '#F1F5F9';
      ctx.fillRect(142, 34, 36, 44);
      ctx.fillStyle = metal;
      ctx.beginPath();
      ctx.arc(160, 270, 26, 0, Math.PI * 2);
      ctx.fill();
    });

    return [await createReferenceFromDataUrl('llave_silueta.png', singleUrl, 'unica', profile)];
  }

  const angles = [0, 90, 180, 270];
  return Promise.all(
    angles.map((deg, idx) => {
      const url = renderCanvasSample(320, 320, (ctx, w, h) => {
        ctx.fillStyle = '#E5E7EB';
        ctx.fillRect(0, 0, w, h);
        const shift = Math.sin((deg * Math.PI) / 180) * 14;
        const grad = ctx.createLinearGradient(95, 0, 225, 0);
        grad.addColorStop(0, '#78350F');
        grad.addColorStop(0.5, '#D97706');
        grad.addColorStop(1, '#451A03');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(125, 55);
        ctx.bezierCurveTo(120, 105, 78, 155, 92, 240);
        ctx.lineTo(118, 275);
        ctx.lineTo(202, 275);
        ctx.lineTo(228, 240);
        ctx.bezierCurveTo(242, 155, 200, 105, 195, 55);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#FEF3C7';
        for (let b = 0; b < 4; b++) {
          ctx.fillRect(108 + b * 24 + shift * 0.4, 155, 10, 14);
          ctx.fillRect(114 + b * 22 - shift * 0.3, 195, 8, 12);
        }
        ctx.fillStyle = '#92400E';
        ctx.fillRect(122, 50, 76, 12);
      });
      return createReferenceFromDataUrl(`jarron_angulo_${idx + 1}.png`, url, 'fotogrametria', profile);
    }),
  );
}
