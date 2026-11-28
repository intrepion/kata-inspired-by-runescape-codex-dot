// Compile-only contract for Embervale's consumed Three.js 0.181.0 API.
declare module 'three' {
  export class Vector3 { constructor(x?:number,y?:number,z?:number); x:number;y:number;z:number;set(x:number,y:number,z:number):this;setScalar(n:number):this;copy(other:Vector3):this;project(camera:OrthographicCamera):this;clone():Vector3;add(other:Vector3):this;lerp(other:Vector3,alpha:number):this }
  class Euler { x:number;y:number;z:number;set(x:number,y:number,z:number):this }
  export class Quaternion {}
  export class Matrix4 {readonly elements:number[];compose(position:Vector3,rotation:Quaternion,scale:Vector3):this}
  export class Object3D { parent:Object3D|null;children:Object3D[];position:Vector3;rotation:Euler;scale:Vector3;matrixWorld:Matrix4;matrix:Matrix4;renderOrder:number;frustumCulled:boolean;readonly isInstancedMesh?:boolean;clone():this;updateMatrix():void;visible:boolean;castShadow:boolean;receiveShadow:boolean;readonly isMesh?:boolean;userData:{nodeId?:string;ground?:boolean;ownedGeometry?:boolean;ownedMaterial?:boolean;leaf?:Object3D;bloom?:Object3D;bomb?:Object3D;kind?:string};add(...items:Object3D[]):this;remove(...items:Object3D[]):this;updateMatrixWorld(force?:boolean):void;traverse(fn:(object:Object3D)=>void):void }
  export class Color { constructor(value?:number);getHex():number;set(value:number):this;setHex(value:number):this }
  export class Fog { constructor(color:number,near:number,far:number) }
  export class Scene extends Object3D { background:Color|null;fog:Fog|null }
  export class Group extends Object3D {}
  export class OrthographicCamera extends Object3D { constructor(left:number,right:number,top:number,bottom:number,near:number,far:number);left:number;right:number;top:number;bottom:number;near:number;far:number;lookAt(target:Vector3):void;lookAt(x:number,y:number,z:number):void;updateProjectionMatrix():void }
  export class BufferGeometry { readonly isBufferGeometry:true; index:object|null;rotateX(angle:number):this;toNonIndexed():BufferGeometry;clone():this;applyMatrix4(matrix:Matrix4):this;dispose():void }
  export class BoxGeometry extends BufferGeometry { constructor(width:number,height:number,depth:number) }
  export class CylinderGeometry extends BufferGeometry { constructor(top:number,bottom:number,height:number,radial:number,vertical?:number,open?:boolean) }
  export class ConeGeometry extends BufferGeometry { constructor(radius:number,height:number,segments:number) }
  export class IcosahedronGeometry extends BufferGeometry { constructor(radius:number,detail?:number) }
  export class TorusGeometry extends BufferGeometry { constructor(radius:number,tube:number,radial:number,tubular:number,arc?:number) }
  export interface MaterialOptions {color?:number;roughness?:number;metalness?:number;side?:number;transparent?:boolean;opacity?:number;map?:CanvasTexture;emissive?:number;emissiveIntensity?:number;depthWrite?:boolean;blending?:number;vertexColors?:boolean}
  class Material { readonly uuid:string;color:Color;clone():this;dispose():void }
  export class MeshStandardMaterial extends Material { constructor(options:MaterialOptions);readonly isMeshStandardMaterial:true }
  export class MeshBasicMaterial extends Material { constructor(options:MaterialOptions);readonly isMeshBasicMaterial:true }
  export class Mesh<M extends Material> extends Object3D {constructor(geometry:BufferGeometry,material:M);geometry:BufferGeometry;material:M;readonly isMesh:true}
  export class HemisphereLight extends Object3D { constructor(sky:number,ground:number,intensity:number) }
  export class DirectionalLight extends Object3D { constructor(color:number,intensity:number);color:Color;intensity:number;target:Object3D;shadow:{mapSize:{set(x:number,y:number):unknown};camera:OrthographicCamera;bias:number;normalBias:number} }
  export class WebGLRenderer { constructor(options:{antialias?:boolean;alpha?:boolean;powerPreference?:WebGLPowerPreference});domElement:HTMLCanvasElement;shadowMap:{enabled:boolean;type:number};outputColorSpace:string;toneMapping:number;toneMappingExposure:number;setPixelRatio(value:number):void;setClearColor(color:number):void;setSize(width:number,height:number,updateStyle?:boolean):void;render(scene:Scene,camera:OrthographicCamera):void;dispose():void }
  export class Plane { constructor(normal:Vector3,constant:number) }
  export const SRGBColorSpace:string;
  export const DoubleSide:number;
  export class CanvasTexture {constructor(canvas:HTMLCanvasElement);colorSpace:string;dispose():void}
  export class PlaneGeometry extends BufferGeometry {constructor(width:number,height:number)}
  export class InstancedMesh<M extends Material> extends Mesh<M> {constructor(geometry:BufferGeometry,material:M,count:number);count:number;instanceMatrix:{setUsage(usage:number):unknown;needsUpdate:boolean};instanceColor:{needsUpdate:boolean}|null;setMatrixAt(index:number,matrix:Matrix4):void;setColorAt(index:number,color:Color):void;dispose():void}
  export class Sprite extends Object3D {constructor(material:SpriteMaterial);material:SpriteMaterial}
  export class SpriteMaterial {constructor(options:{map:CanvasTexture;transparent:boolean;depthTest?:boolean});map:CanvasTexture;opacity:number;dispose():void}
  export class Raycaster {ray:{intersectPlane(plane:Plane,target:Vector3):Vector3|null};setFromCamera(pointer:Vector2,camera:OrthographicCamera):void;intersectObjects(objects:Object3D[],recursive:boolean):{object:Object3D}[]}
  export class Vector2 {constructor(x?:number,y?:number);set(x:number,y:number):this}
  export class RingGeometry extends BufferGeometry { constructor(inner:number,outer:number,segments:number) }
  export const MathUtils:{clamp(value:number,min:number,max:number):number;damp(value:number,target:number,lambda:number,dt:number):number};
  export const PCFSoftShadowMap:number;
}
