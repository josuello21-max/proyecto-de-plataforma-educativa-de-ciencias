#!/bin/bash
# hoja.sh dir salida a.jpg b.jpg c.jpg d.jpg → hoja de contacto 2×2
cd $1; ffmpeg -v error -y -i $3 -i $4 -i $5 -i $6 -filter_complex "[0][1]hstack[a];[2][3]hstack[b];[a][b]vstack,scale=1920:-2" $2
