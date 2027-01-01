import bpy, time, math
bpy.ops.wm.read_factory_settings(use_empty=True)
s=bpy.context.scene; s.render.engine='CYCLES'; c=s.cycles
try: c.denoiser='OPENIMAGEDENOISE'; print('oidn ok')
except Exception as e: print('no oidn', e)
bpy.ops.mesh.primitive_grid_add(x_subdivisions=700,y_subdivisions=700,size=40)
g=bpy.context.object
t=bpy.data.textures.new('n','CLOUDS'); t.noise_scale=1.2
m=g.modifiers.new('d','DISPLACE'); m.texture=t; m.strength=1.5
mat=bpy.data.materials.new('m'); mat.use_nodes=True; b=mat.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value=(.2,.12,.06,1); b.inputs['Roughness'].default_value=.6; b.inputs['Subsurface Weight'].default_value=.0
g.data.materials.append(mat)
bpy.ops.mesh.primitive_uv_sphere_add(radius=4,location=(0,0,4),segments=128,ring_count=64); o=bpy.context.object; bpy.ops.object.shade_smooth()
m2=bpy.data.materials.new('s'); m2.use_nodes=True; b=m2.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value=(.8,.75,.65,1); b.inputs['Subsurface Weight'].default_value=.3; b.inputs['Roughness'].default_value=.25; o.data.materials.append(m2)
w=bpy.data.worlds.new('w'); s.world=w; w.use_nodes=True; n=w.node_tree.nodes; sky=n.new('ShaderNodeTexSky'); print('sky types',[i.identifier for i in sky.bl_rna.properties['sky_type'].enum_items]); w.node_tree.links.new(sky.outputs[0],n['Background'].inputs[0]); n['Background'].inputs[1].default_value=.3
cam=bpy.data.cameras.new('c'); co=bpy.data.objects.new('c',cam); s.collection.objects.link(co); co.location=(0,-22,6); co.rotation_euler=(math.radians(80),0,0); s.camera=co; cam.dof.use_dof=True; cam.dof.focus_distance=20; cam.dof.aperture_fstop=.4
s.render.resolution_x=1280; s.render.resolution_y=720; s.render.threads_mode='AUTO'
c.samples=32; c.use_denoising=True; c.use_adaptive_sampling=True; c.adaptive_threshold=.03; c.max_bounces=6; c.caustics_reflective=False; c.caustics_refractive=False
s.render.filepath='/tmp/bench.png'; t0=time.time(); bpy.ops.render.render(write_still=True); print('render',time.time()-t0)
s.cycles.use_fast_gi=False
