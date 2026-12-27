/* noface.js : accessoire NO FACE.
   Tout perso dont un parent a userData.noFace = true voit sa tête réduite à un point. */
(function () {
    var update = THREE.Skeleton.prototype.update;
    // Kareem (squelette Mixamo) : son visage est accroché à l'os du cou, pas à celui de la tête
    var HEAD = /^(head(_jnt)?(_\d+)?|mixamorig:?neck(_\d+)?)$/i;
    THREE.Skeleton.prototype.update = function () {
        for (var i = 0; i < this.bones.length; i++) {
            var head = this.bones[i];
            if (!head || !HEAD.test(head.name)) continue;
            var off = false;
            for (var p = head; p; p = p.parent) if (p.userData.noFace) { off = true; break; }
            if (off) {
                if (!head.userData.faceScale) head.userData.faceScale = head.scale.clone();
                head.scale.setScalar(0.001);
                head.updateMatrixWorld(true);
            } else if (head.userData.faceScale) {
                head.scale.copy(head.userData.faceScale);
                delete head.userData.faceScale;
                head.updateMatrixWorld(true);
            }
        }
        update.apply(this, arguments);
    };
})();
