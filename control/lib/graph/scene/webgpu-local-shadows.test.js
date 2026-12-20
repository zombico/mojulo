import { readFileSync } from 'node:fs'
import { describe, expect, it, vi } from 'vitest'
import { createLocalShadowMap, withLocalShadows } from './webgpu-local-shadows.js'

const viewer = readFileSync(new URL('../../../scripts/webgpu-geocube/geocube.html', import.meta.url), 'utf8')

describe('local light shadows', () => {
  it('keeps unrequested exports byte identical and checks the live viewer hooks', () => {
    expect(withLocalShadows(viewer)).toBe(viewer)
    expect(withLocalShadows(viewer, false)).toBe(viewer)
    const page = withLocalShadows(viewer, { maxLights: 2, resolution: 128 })
    expect(page).toContain('Math.min(2, SC.lights.length)')
    expect(page).toContain('instances: instB')
    expect(page).toContain('localLight(v.world, G, i, w)')
    expect(page).toContain('localLight(p, n, i, w)')
    expect(page).toContain('pointMap.view')
    expect(page).toContain("QS.get('localShadows') === '0'")
    expect(() => withLocalShadows('', true)).toThrow(/hook/)
  })

  it('bounds allocations and rejects malformed lights before rendering', () => {
    for (const options of [{ maxLights: 0 }, { maxLights: 33 }, { resolution: 8192 }, { resolution: 17.5 }])
      expect(() => withLocalShadows(viewer, options)).toThrow(RangeError)
    const device = { limits: { maxTextureArrayLayers: 6, maxTextureDimension2D: 512 } }
    for (const lights of [[], [[1, 2, 3], [4, 5, 6]], [[0, NaN, 1]]])
      expect(() => createLocalShadowMap({ device, lights })).toThrow(/dimensions|finite/)
  })

  it.each([false,true])('projects each light into six aligned faces and preserves indexed instance ranges (dynamic %s)', dynamic => {
    vi.stubGlobal('GPUTextureUsage', { RENDER_ATTACHMENT: 1, TEXTURE_BINDING: 2 })
    vi.stubGlobal('GPUBufferUsage', { UNIFORM: 1, COPY_DST: 2 })
    try {
      const texture = { createView: vi.fn(() => ({})), destroy: vi.fn() }
      const uniforms = { destroy: vi.fn() }
      const pass = { setPipeline() {}, setBindGroup() {}, setVertexBuffer() {}, setIndexBuffer() {},
        drawIndexed: vi.fn(), end: vi.fn() }
      const device = {
        limits: { maxTextureArrayLayers: 256, maxTextureDimension2D: 8192, minUniformBufferOffsetAlignment: 256 },
        createShaderModule() {}, createRenderPipeline: () => ({ getBindGroupLayout() {} }),
        createTexture: vi.fn(() => texture), createBuffer: () => uniforms,
        createCommandEncoder: () => ({ beginRenderPass: () => pass, finish() {} }),
        createBindGroup: vi.fn(), queue: { writeBuffer: vi.fn(), submit: vi.fn() },
      }
      const lights = [[2, 4, 6], [-3, 8, 1]]
      const instances = {}
      const map = createLocalShadowMap({ device, lights, instances, dynamic, resolution: 128,
        draws: [{ indexCount: 36, count: 3, firstIndex: 10, baseVertex: 8, first: 7 }] })
      expect(device.createTexture.mock.calls[0][0].size).toEqual([128, 128, 12])
      const poses = device.queue.writeBuffer.mock.calls[0][2]
      for (let i = 0; i < 12; i++) {
        expect([...poses.slice(i * 64, i * 64 + 4)]).toEqual([...lights[Math.floor(i / 6)], i % 6])
        const { entries } = device.createBindGroup.mock.calls[i][0]
        expect(entries[0].resource.offset).toBe(i * 256)
        expect(entries[1].resource.buffer).toBe(instances)
        expect(texture.createView.mock.calls[i][0].baseArrayLayer).toBe(i)
        expect(pass.drawIndexed.mock.calls[i]).toEqual([36, 3, 10, 8, 7])
      }
      expect(device.queue.submit).toHaveBeenCalledTimes(1)
      expect(uniforms.destroy).toHaveBeenCalledTimes(dynamic ? 0 : 1)
      if(dynamic){
        map.refresh()
        expect(pass.drawIndexed).toHaveBeenCalledTimes(24)
        expect(device.createBindGroup).toHaveBeenCalledTimes(12)
        expect(device.createTexture).toHaveBeenCalledTimes(1)
      }
      expect(texture.destroy).not.toHaveBeenCalled()
      map.destroy()
      expect(uniforms.destroy).toHaveBeenCalledTimes(1)
      expect(texture.destroy).toHaveBeenCalledTimes(1)
    } finally {
      vi.unstubAllGlobals()
    }
  })
})
