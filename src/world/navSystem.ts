import * as THREE from 'three';
import { Pathfinding } from 'three-pathfinding';
import { buildDistrictNavGeometry, type DistrictDioramaLayout } from './worldLayout';

export class NavSystem {
  private readonly pathfinding = new Pathfinding();
  private readonly zoneId: string;
  private readonly groupId: number;

  constructor(layout: DistrictDioramaLayout) {
    this.zoneId = layout.districtId;
    const navGeo = buildDistrictNavGeometry(layout);
    const zone = Pathfinding.createZone(navGeo, 0.15);
    this.pathfinding.setZoneData(this.zoneId, zone);
    navGeo.dispose();

    const probe = new THREE.Vector3(layout.spawnPos[0], 0, layout.spawnPos[1]);
    this.groupId = this.pathfinding.getGroup(this.zoneId, probe) ?? 0;
  }

  public findPath(from: THREE.Vector3, to: THREE.Vector3): THREE.Vector3[] {
    try {
      const startNode = this.pathfinding.getClosestNode(from, this.zoneId, this.groupId);
      const endNode = this.pathfinding.getClosestNode(to, this.zoneId, this.groupId);
      if (!startNode || !endNode) {
        return [to.clone()];
      }
      const path = this.pathfinding.findPath(
        startNode.centroid,
        endNode.centroid,
        this.zoneId,
        this.groupId,
      );
      if (!path || path.length === 0) {
        return [to.clone()];
      }
      // Replace final centroid with exact target point so NPCs land accurately at benches/workstations
      path[path.length - 1] = to.clone();
      return path;
    } catch {
      return [to.clone()];
    }
  }
}
