/* 整集播放器的一格：?act=目录名。画面程序、图片、字幕样式全用那一幕自己的（下面这个 base 把相对路径都指到那一幕的目录）。
   沙盒站不许网页里直接写脚本，所以放在单独的文件里。 */
var Q = /[?&]act=([\w-]+)/.exec(location.search), ACT = Q ? Q[1] : '';
document.write('<base href="../' + ACT + '/"><link rel="stylesheet" href="css/player.css"><link rel="stylesheet" href="../episode/css/frame.css">');
