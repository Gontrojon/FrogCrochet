// Guía de uso: un apartado por pantalla, con los nombres de los botones tal cual salen en la web.
// Si cambia un botón o se añade algo, se apunta aquí (los atajos están en Ayuda.jsx).
export const GUIA = [
  {
    id: 'empezar', titulo: 'Empezar', contenido: (
      <>
        <p>FrogCrochet sirve para escribir patrones de amigurumi, verlos en 3D y en diagrama, montarlos y tejerlos contando los puntos.</p>
        <h4>Tus proyectos</h4>
        <ul>
          <li><b>Nuevo proyecto</b> crea uno vacío. Un proyecto es un muñeco: sus lanas, sus piezas y sus notas.</li>
          <li>Pulsa el nombre de un proyecto para abrirlo. <b>Duplicar</b> hace una copia para probar cambios sin estropear el original.</li>
          <li><b>Exportar</b> guarda un proyecto en un archivo para pasárselo a otra persona. <b>Importar archivo</b> lo abre: siempre entra como un proyecto nuevo, nunca pisa uno que ya tengas.</li>
        </ul>
        <h4>Dónde se guarda todo</h4>
        <p>Los proyectos se guardan <b>solo en este navegador</b>, en este ordenador. No hay cuenta ni nube: si se borran los datos del navegador o cambias de ordenador, se pierden.</p>
        <p>Por eso está <b>Copia de seguridad</b>: descarga un archivo con todos tus proyectos. Guárdalo en otro sitio (un pendrive, el correo…). Para recuperarlos, <b>Importar archivo</b> con esa copia.</p>
        <p>Si pasa un tiempo sin hacer copia y has cambiado algo, sale una franja amarilla arriba. Puedes hacerla en ese momento o que te lo recuerde en 7 días. Cada cuántos días avisa se elige debajo de la lista de proyectos.</p>
      </>
    ),
  },
  {
    id: 'proyecto', titulo: 'Un proyecto', contenido: (
      <>
        <ul>
          <li><b>Materiales</b>: el tamaño de ganchillo y las lanas. Con <b>Añadir lana</b> pones su nombre y su color; ese color es el que se ve en el 3D y en el diagrama.</li>
          <li><b>Piezas</b>: cada parte del muñeco (cabeza, cuerpo, brazo…). Pulsa un tipo en <b>Añadir pieza</b>:
            <ul>
              <li><b>Anillo mágico en espiral</b> o <b>con vueltas cerradas</b>: lo normal en amigurumi.</li>
              <li><b>Círculo plano (vueltas cerradas)</b>: se ve siempre plano (posavasos, ojos, suelas…).</li>
              <li><b>Óvalo con cadeneta</b>: alrededor de una cadeneta (suelas, hocicos…).</li>
              <li><b>Plana de ida y vuelta</b>: filas, como una bufanda o una oreja plana.</li>
            </ul>
          </li>
          <li><b>Tejer</b> junto a una pieza abre el modo tejer. <b>Montaje</b> junta las piezas en 3D. <b>Imprimir / PDF</b> prepara la hoja.</li>
          <li><b>Notas</b>: texto y fotos. Marca <b>De materiales</b> si la nota es de materiales (sale en ese apartado del PDF). Los enlaces que pegues se pueden pulsar.</li>
        </ul>
      </>
    ),
  },
  {
    id: 'patron', titulo: 'Escribir el patrón', contenido: (
      <>
        <p>Al abrir una pieza ves el patrón a la izquierda (se escribe solo, como en un patrón de papel) y, a la derecha, la vuelta elegida para editarla.</p>
        <h4>Añadir puntos</h4>
        <ul>
          <li>Pulsa una vuelta del patrón para elegirla y añade puntos con la paleta (pb, mpa, pa, aum…). Si pulsas dos veces el mismo, se suman: «2 pb».</li>
          <li><b>Siguiente punto aparte</b>: para que el siguiente no se sume al anterior.</li>
          <li><b>( Repetir una parte</b>: lo que añadas va dentro de una repetición, «(1 pb, 1 aum) x6». Ciérrala con <b>Cerrar repetición )</b>.</li>
          <li><b>Repetir toda la vuelta</b>: una vez, <b>hasta el final de la vuelta</b> (la app calcula cuántas veces cabe) o un número de veces.</li>
          <li><b>Vueltas iguales seguidas</b>: para «V4-V7: 18 pb» en vez de escribir cuatro vueltas.</li>
          <li>Con vueltas cerradas o filas planas: <b>Cadenetas de subida</b> y si <b>la subida cuenta como 1 punto</b>.</li>
        </ul>
        <h4>Cambiar un punto</h4>
        <p>Pulsa un punto de la vuelta para marcarlo: cambia su cantidad con − y +, su hebra, su color, o márcalo <b>en el mismo punto</b> (abanico: «3 pa en el mismo punto») o <b>en el hueco</b>.</p>
        <h4>Avisos</h4>
        <p>La app cuenta los puntos. Si una vuelta gasta más o menos de los que dejó la anterior, sale «⚠ Faltan…» o «⚠ Sobran…». Si hay vueltas iguales seguidas, te ofrece juntarlas.</p>
        <p><b>Copiar texto</b> copia el patrón escrito. Lo que cambies se guarda solo; para volver atrás, <b>Ctrl + Z</b>.</p>
      </>
    ),
  },
  {
    id: 'especiales', titulo: 'Puntos especiales y huecos', contenido: (
      <>
        <ul>
          <li><b>Piña</b> (5 pa unidos) y <b>popcorn</b> (5 pa en el mismo punto, cerrado): cuentan como 1 punto y en el 3D salen como un bultito.</li>
          <li><b>Hebra trasera o delantera</b>: se elige en el punto marcado. En el 3D se ve una rayita en esa vuelta.</li>
        </ul>
        <h4>Huecos de cadeneta</h4>
        <p>Una cadeneta dentro de la vuelta («1 pa, 1 cd») deja un hueco, y cuenta como un punto. En la vuelta siguiente, encima de ese hueco puedes:</p>
        <ul>
          <li>Tejer <b>en el hueco</b>: marca la casilla en el punto («3 pa en el hueco»).</li>
          <li><b>saltar el hueco</b>: el botón «saltar» de la paleta; no se teje nada encima.</li>
          <li>Hacer otra cadeneta <b>sobre el hueco</b>: marca la casilla en la cadeneta, y el agujero sigue subiendo en columna.</li>
        </ul>
        <p>Si algo de esto no cae encima de una cadeneta, la app avisa.</p>
      </>
    ),
  },
  {
    id: '3d', titulo: 'Vista 3D y forma', contenido: (
      <>
        <ul>
          <li>Arrastra para girar la pieza y usa la rueda para acercar. Pulsa una vuelta en el 3D para elegirla en el patrón. <b>Centrar</b> la vuelve a encuadrar; <b>Ver en grande</b> la abre en una ventana.</li>
          <li><b>Punta del anillo mágico redondeada</b>: el principio redondo en vez de en pico.</li>
          <li><b>Sin relleno (aplastada)</b>: para piezas que no se rellenan.</li>
          <li>Si una vuelta crece más de lo que cabe plano, el borde sale ondulado, como pasa al tejerlo.</li>
        </ul>
        <h4>Forma</h4>
        <p>El botón <b>Forma</b> enseña la silueta de la pieza con un asa por vuelta. Arrastra un asa para hacer la vuelta más ancha o más estrecha: la app reescribe esa vuelta en pb con los aumentos o disminuciones repartidos. <b>Añadir vuelta arriba</b>, <b>Quitar la última</b> y <b>Deshacer</b> están debajo. Si la vuelta tenía puntos especiales, avisa antes.</p>
      </>
    ),
  },
  {
    id: 'diagrama', titulo: 'Diagrama', contenido: (
      <>
        <p>El botón <b>Diagrama</b> dibuja la pieza con los símbolos de siempre: × punto bajo, T medio punto alto, T con una raya punto alto (dos rayas el doble, tres el triple), óvalo cadeneta, óvalo relleno punto deslizado, V aumento, Λ disminución.</p>
        <h4>Cambiarlo pulsando</h4>
        <ul>
          <li>Pulsa un símbolo y sale su menú: <b>Cambiar por</b> otro punto, <b>Quitar</b>, <b>Añadir detrás</b>, hebra, color, <b>en el hueco</b> y <b>Uno más en el mismo punto (V)</b>.</li>
          <li>Si ese punto se repite, pregunta si cambiar <b>solo este punto</b> o <b>todas las repeticiones</b>. Si la vuelta es una de varias iguales (V4-V7), si solo esa o todas.</li>
        </ul>
        <h4>Hacerlo desde cero</h4>
        <p>Sin ningún símbolo elegido, a la derecha está <b>Seguir tejiendo</b>: los puntos que pulses se enganchan al siguiente libre de la vuelta anterior. <b>El último, uno más en el mismo punto (V)</b> hace la V. <b>Nueva vuelta</b> empieza otra. También funcionan los atajos del teclado.</p>
      </>
    ),
  },
  {
    id: 'tejer', titulo: 'Modo tejer', contenido: (
      <>
        <ul>
          <li>Enseña la vuelta que toca en grande y lo que hay que hacer <b>ahora</b>.</li>
          <li>Pulsa el botón grande (o la barra espaciadora) cada vez que hagas un punto; <b>−1</b> (o Borrar) si te equivocas.</li>
          <li><b>Contar</b>: <b>Por punto</b> (cada punto) o <b>Por grupo</b> (cada repetición).</li>
          <li><b>Vuelta hecha</b> (o Intro) pasa a la siguiente. Con <b>Pasar sola a la siguiente vuelta</b> lo hace al llegar al final.</li>
          <li>Si la pieza se hace varias veces (dos brazos…), cada una lleva su propia cuenta.</li>
          <li>A la derecha, el <b>3D</b> o el <b>Diagrama</b>, con la vuelta actual resaltada.</li>
          <li>Recuerda por dónde ibas aunque cierres la web.</li>
        </ul>
      </>
    ),
  },
  {
    id: 'montaje', titulo: 'Montaje', contenido: (
      <>
        <ul>
          <li>Pulsa una pieza en la lista o en el 3D y arrástrala para moverla. Arrastrando el fondo giras la vista.</li>
          <li>Botones para moverla poco a poco (← Izquierda, ↑ Arriba, Hacia delante…) y girarla (Inclinar, Girar, Ladear).</li>
          <li>Las piezas planas también se pueden <b>curvar</b> (como una falda) y <b>doblar</b> (como una oreja).</li>
          <li><b>Volver a su sitio</b> la devuelve a la fila. <b>Deshacer</b> y <b>Rehacer</b> (Ctrl + Z / Ctrl + Y).</li>
        </ul>
      </>
    ),
  },
  {
    id: 'imprimir', titulo: 'Imprimir y PDF', contenido: (
      <>
        <ul>
          <li>En <b>Qué sale</b> eliges las partes (muñeco montado, materiales, 3D y diagrama de cada pieza, notas y sus fotos) y en <b>Piezas</b>, cuáles.</li>
          <li>Cada vuelta lleva casillas para ir tachando, una columna por cada vez que se hace la pieza.</li>
          <li>Pulsa <b>Imprimir / PDF</b>. Para un PDF, en la ventana de imprimir elige «Guardar como PDF» (o «Microsoft Print to PDF»).</li>
        </ul>
      </>
    ),
  },
]
