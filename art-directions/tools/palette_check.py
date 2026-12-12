#!/usr/bin/env python3
"""Colour-vision check of the site palette (docs/DIRECTION-ARTISTIQUE.md, section 2).

Simulates protanopia, deuteranopia and tritanopia (Machado et al. 2009, severity 1.0,
in linear sRGB), then measures the OKLab distance of every pair of roles that share
the screen in the same chapter. A pair under THRESHOLD needs a second cue
(shape, size, label, position): the document lists those exceptions.

Usage: python3 art-directions/tools/palette_check.py
"""
import itertools
import math

THRESHOLD = 0.09  # OKLab distance; ~0.02 is barely perceptible, >0.1 reads as a different category

PALETTE = {
    # nucleic acids
    'A': '#F2CF3B', 'U': '#87CFF1', 'G': '#F2713A', 'C': '#B57BFF', 'T': '#5CD4AA', 'I (inosine)': '#D05050',
    'ADN matrice': '#8FA8F0', 'ADN codant': '#6A80AA', 'ARNm squelette': '#EADCC2',
    # machines
    'ARN pol II': '#6A5AE0', 'ribosome 60S': '#77DDCA', 'ribosome 40S': '#2F9EE8',
    'ARNt': '#B7317E', 'SRP': '#D7D7F6', 'translocon': '#5866F0',
    # insulin
    'peptide signal': '#9AA0A8', 'chaine B': '#F59E2A', 'peptide C': '#D0B0FF',
    'chaine A': '#89EA66', 'pont S-S': '#FFFFFF', 'paire dibasique': '#2A55B8',
    # facteurs et enzymes (bibliotheque de molecules, section 2.9)
    'eIF': '#D48490', 'eEF1A': '#CCB987', 'eEF2': '#9179BB', 'eRF1': '#B0604A', 'eRF3': '#C9AE86',
    'aaRS': '#ADC1A9', 'recepteur SRP': '#80AAD7', 'signal peptidase': '#7A3E9D', 'PDI': '#8A6E97',
    'PC1/3': '#736DC3', 'CPE': '#D15264', 'zinc': '#BFE6F0',
    # maturation de l'ARN et export (noyau, pore)
    'coiffe': '#8E51B6', 'intron': '#78A380', 'ARN degrade': '#A3A0A6', 'spliceosome': '#BD4334',
    'NXF1': '#277A55', 'aa hydrophobe (Met)': '#D8D2C4', 'proteines mRNP': '#9C9488', 'pore nucleaire': '#B8C4D6', 'enveloppe nucleaire': '#7FA3C8',
}

# Roles that appear together on screen.
CHAPTERS = {
    'Transcription (noyau)': ['A', 'U', 'G', 'C', 'T', 'ADN matrice', 'ADN codant', 'ARNm squelette', 'ARN pol II'],
    'Traduction (cytoplasme, RE)': ['A', 'U', 'G', 'C', 'ARNm squelette', 'ribosome 60S', 'ribosome 40S', 'ARNt',
                                    'SRP', 'translocon', 'peptide signal', 'chaine B', 'peptide C', 'chaine A',
                                    'eIF', 'eEF1A', 'eEF2', 'eRF1', 'eRF3', 'aaRS', 'recepteur SRP', 'signal peptidase'],
    'Maturation de l ARN (noyau)': ['A', 'U', 'G', 'C', 'ADN matrice', 'ADN codant', 'ARNm squelette', 'ARN pol II', 'coiffe',
                                    'intron', 'ARN degrade', 'spliceosome'],
    'Export (pore)': ['A', 'U', 'G', 'C', 'ARNm squelette', 'coiffe', 'NXF1', 'proteines mRNP', 'pore nucleaire',
                      'enveloppe nucleaire', 'ADN matrice', 'ADN codant'],
    'Charge des ARNt et initiation (cytoplasme)': ['A', 'U', 'G', 'C', 'I (inosine)', 'ARNm squelette', 'ARNt', 'aaRS', 'aa hydrophobe (Met)',
                                                   'eIF', 'coiffe', 'ribosome 40S', 'ribosome 60S'],
    'Maturation (RE, Golgi, granule)': ['peptide signal', 'chaine B', 'peptide C', 'chaine A', 'pont S-S',
                                        'paire dibasique', 'PDI', 'PC1/3', 'CPE', 'zinc'],
}

# Pairs above THRESHOLD on their hex, but close once rendered side by side (screen review): always
# printed, with the second cue documented in DIRECTION-ARTISTIQUE.md section 2.9.
WATCH = [
    # review C5 pass 3: two neighbouring blues in deuteranopia at the cleavage (363 s)
    ('signal peptidase', 'translocon', 'forme (enzyme globulaire au ras de la membrane, cote lumiere, contre '
     'anneau d helices dans la membrane) ; etiquette « Signal peptidase » jusqu a 3 s apres la coupure'),
]

MACHADO = {
    'protan': [[0.152286, 1.052583, -0.204868], [0.114503, 0.786281, 0.099216], [-0.003882, -0.048116, 1.051998]],
    'deutan': [[0.367322, 0.860646, -0.227968], [0.280085, 0.672501, 0.047413], [-0.011820, 0.042940, 0.968881]],
    'tritan': [[1.255528, -0.076749, -0.178779], [-0.078411, 0.930809, 0.147602], [0.004733, 0.691367, 0.303900]],
}


def to_linear(h):
    h = h.lstrip('#')
    out = []
    for i in (0, 2, 4):
        c = int(h[i:i + 2], 16) / 255
        out.append(c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4)
    return out


def oklab(rgb):
    r, g, b = rgb
    l = 0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b
    m = 0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b
    s = 0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b
    l, m, s = (max(v, 0) ** (1 / 3) for v in (l, m, s))
    return (0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s,
            1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s,
            0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s)


def simulate(h, kind):
    c = to_linear(h)
    if kind == 'normal':
        return c
    m = MACHADO[kind]
    return [min(1, max(0, sum(m[i][j] * c[j] for j in range(3)))) for i in range(3)]


def distance(a, b, kind):
    return math.dist(oklab(simulate(a, kind)), oklab(simulate(b, kind)))


if __name__ == '__main__':
    weak = 0
    for chapter, roles in CHAPTERS.items():
        print(f'\n## {chapter}')
        for r1, r2 in itertools.combinations(roles, 2):
            ds = {k: distance(PALETTE[r1], PALETTE[r2], k) for k in ('normal', 'protan', 'deutan', 'tritan')}
            worst = min(ds['normal'], ds['protan'], ds['deutan'])
            if worst < THRESHOLD:
                weak += 1
                print(f'  FAIBLE  {r1:>15} / {r2:<15} N={ds["normal"]:.3f} P={ds["protan"]:.3f} '
                      f'D={ds["deutan"]:.3f} T={ds["tritan"]:.3f}')
    print(f'\n{weak} paire(s) sous {THRESHOLD} : chacune doit avoir un indice secondaire documenté.')
    print('\n## A surveiller (proches a l ecran)')
    for r1, r2, cue in WATCH:
        ds = {k: distance(PALETTE[r1], PALETTE[r2], k) for k in ('normal', 'protan', 'deutan', 'tritan')}
        print(f'  ECRAN   {r1:>15} / {r2:<15} N={ds["normal"]:.3f} P={ds["protan"]:.3f} '
              f'D={ds["deutan"]:.3f} T={ds["tritan"]:.3f}  -> {cue}')
