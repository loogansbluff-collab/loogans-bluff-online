import { Quaternion,Vector3 } from "three";
const down=new Vector3(0,-1,0);
const upper=.23,lower=.20;
// Local, two-joint scratch pose, with elbow bent away from the torso. Reuse
// scratch vectors/quaternions rather than allocating them per animation frame.
export function makeAvatarArmSolver(){
  const delta=new Vector3(),out=new Vector3(),joint=new Vector3(),fore=new Vector3(),upQuat=new Quaternion(),foreQuat=new Quaternion(),localFore=new Quaternion();
  return (shoulder:Vector3,target:Vector3,side:number)=>{
    delta.copy(target).sub(shoulder);
    const d=Math.max(.05,Math.min(upper+lower-.004,delta.length()));
    delta.normalize();
    // Choose an outward elbow with a small forward bias.
    out.set(side,0,.22).addScaledVector(delta,-(side*delta.x+.22*delta.z)).normalize();
    const along=(upper*upper-lower*lower+d*d)/(2*d);
    const bend=Math.sqrt(Math.max(0,upper*upper-along*along));
    joint.copy(delta).multiplyScalar(along).addScaledVector(out,bend);
    fore.copy(delta).multiplyScalar(d).sub(joint);
    upQuat.setFromUnitVectors(down,joint.normalize());
    foreQuat.setFromUnitVectors(down,fore.normalize());
    localFore.copy(upQuat).invert().multiply(foreQuat);
    return {shoulder:upQuat,elbow:localFore};
  };
}
